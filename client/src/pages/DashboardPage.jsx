import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Flame, Hourglass, ListTodo, Target } from 'lucide-react';
import { axisTick, chartGrid, chartTooltip } from '../components/Charts';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardApi } from '../services/api';
import { formatDateTime, formatMinutes, greeting, percent } from '../utils/format';
import { SESSION_LABELS } from '../utils/constants';

const tones = {
  positive: 'emerald',
  attention: 'amber',
  neutral: 'slate',
};

export function DashboardPage() {
  const { user } = useAuth();
  const { loading, error, data, reload } = useAsyncData(async () => {
    const [summary, insights] = await Promise.all([
      dashboardApi.summary(),
      dashboardApi.insights(),
    ]);
    return { summary: summary.data.data, insights: insights.data.data };
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-32" />)}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const { summary, insights } = data;
  const score = summary.focusScore;

  return (
    <div>
      <PageHeader
        eyebrow={greeting()}
        title={user?.name?.split(' ')[0] || 'there'}
        subtitle="A snapshot of your study time, goal, streak, and the sessions you just finished."
      />
      {error ? <div className="mb-4"><ErrorState message={error} onRetry={reload} /></div> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Hourglass} label="Total study time" value={`${summary.totalStudyHours}h`} detail={`${summary.totalStudyMinutes} focus minutes logged`} />
        <Stat icon={Target} label="Today" value={`${summary.todayCompletedSessions}`} detail={`${formatMinutes(summary.todayStudyMinutes)} of ${formatMinutes(summary.dailyGoalMinutes)} goal`} progress={summary.dailyGoalProgress} />
        <Stat icon={Flame} label="Study streak" value={`${summary.streak}d`} detail={summary.streak > 0 ? 'Days with a completed focus session' : 'Finish a focus session to start'} />
        <Stat icon={ListTodo} label="Focus score" value={score.score} detail="This week · not a clinical measure" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Weekly productivity</h2>
              <p className="text-sm text-slate-500">{formatMinutes(summary.weeklyStudyMinutes)} of {formatMinutes(summary.weeklyGoalMinutes)} this week · {percent(summary.weeklyGoalProgress)}</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.weeklyChart}>
                <CartesianGrid stroke={chartGrid} vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} width={32} />
                <Tooltip contentStyle={chartTooltip} formatter={(value) => [`${value} min`, 'Focus']} />
                <Bar dataKey="minutes" fill="#4f46e5" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-slate-900">Focus score</h2>
          <p className="mt-1 text-4xl font-semibold tracking-tight text-slate-900">{score.score}</p>
          <p className="mt-2 text-xs leading-5 text-slate-500">{score.note}</p>
          <div className="mt-4 space-y-3">
            {score.components.map((part) => (
              <div key={part.key}>
                <div className="mb-1 flex justify-between text-xs text-slate-500">
                  <span>{part.label}</span>
                  <span>{part.points} pts</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.round(part.ratio * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="text-base font-semibold text-slate-900">Insights</h2>
          <ul className="mt-4 space-y-3">
            {insights.map((insight) => (
              <li key={insight.id} className="rounded-2xl bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-700">
                <Badge tone={tones[insight.tone] || 'slate'}>{insight.tone}</Badge>
                <p className="mt-2">{insight.text}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent sessions</h2>
            <Link to="/history" className="text-sm font-semibold text-indigo-600">History</Link>
          </div>
          {summary.recentSessions.length === 0 ? (
            <EmptyState title="No sessions yet" message="Completed timer sessions will show up here." />
          ) : (
            <ul className="space-y-3">
              {summary.recentSessions.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{session.subject || SESSION_LABELS[session.type]}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(session.startedAt)}</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-700">{formatMinutes(session.actualDurationSeconds / 60)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Upcoming tasks</h2>
            <Link to="/tasks" className="text-sm font-semibold text-indigo-600">Tasks</Link>
          </div>
          {summary.upcomingTasks.length === 0 ? (
            <EmptyState title="Nothing scheduled" message="Add a task with a deadline to see it here." />
          ) : (
            <ul className="space-y-3">
              {summary.upcomingTasks.map((task) => (
                <li key={task.id} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{task.title}</p>
                    <p className="text-xs text-slate-500">{task.subject}</p>
                  </div>
                  <p className={`text-xs font-medium ${task.deadline && new Date(task.deadline) < new Date() ? 'text-rose-600' : 'text-slate-500'}`}>
                    {task.deadline ? formatDateTime(task.deadline) : 'No deadline'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, detail, progress }) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Icon size={16} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
      {progress != null ? (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      ) : null}
    </Card>
  );
}
