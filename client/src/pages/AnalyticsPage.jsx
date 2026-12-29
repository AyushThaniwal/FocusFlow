import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { axisTick, chartColors, chartGrid, chartTooltip } from '../components/Charts';
import { Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { sessionApi } from '../services/api';
import { formatMinutes } from '../utils/format';

export function AnalyticsPage() {
  const { loading, error, data, reload } = useAsyncData(async () => {
    const response = await sessionApi.analytics();
    return response.data.data;
  }, []);

  if (loading && !data) return <Skeleton className="h-96" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const taskData = [
    { name: 'Completed', value: data.tasks.completed },
    { name: 'Incomplete', value: data.tasks.incomplete },
  ];
  const hasTasks = taskData.some((item) => item.value > 0);
  const hasStudy = data.daily.some((day) => day.minutes > 0);

  return (
    <div>
      <PageHeader
        eyebrow="Trends"
        title="Productivity analytics"
        subtitle="Charts are calculated from your saved sessions, tasks, and distraction records."
      />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="This month" value={formatMinutes(data.monthly.minutes)} />
        <Metric label="Sessions this month" value={data.monthly.sessions} />
        <Metric label="Active days" value={data.monthly.activeDays} />
        <Metric label="Avg. concentration" value={data.monthly.avgRating ?? '—'} />
      </div>
      <p className="mb-4 text-sm text-slate-500">
        Last month: {formatMinutes(data.monthly.previousMonthMinutes)}. Focus score this week: {data.focusScore.score}.
      </p>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Daily study duration</h2>
          <ChartFrame empty={!hasStudy} message="Complete a focus session to see daily minutes.">
            <BarChart data={data.daily}>
              <CartesianGrid stroke={chartGrid} vertical={false} />
              <XAxis dataKey="dayLabel" tick={axisTick} interval={4} axisLine={false} tickLine={false} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={chartTooltip} formatter={(value) => [`${value} min`, 'Focus']} />
              <Bar dataKey="minutes" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartFrame>
        </Card>
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Weekly trend</h2>
          <ChartFrame empty={data.weekly.every((week) => week.minutes === 0)} message="Weekly totals appear after your first saved session.">
            <LineChart data={data.weekly}>
              <CartesianGrid stroke={chartGrid} vertical={false} />
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={chartTooltip} formatter={(value) => [`${value} min`, 'Focus']} />
              <Line type="monotone" dataKey="minutes" stroke="#0ea5e9" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ChartFrame>
        </Card>
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Study time by subject</h2>
          <ChartFrame empty={data.bySubject.length === 0} message="Subjects come from the names you attach to focus sessions.">
            <BarChart data={data.bySubject} layout="vertical" margin={{ left: 16 }}>
              <CartesianGrid stroke={chartGrid} horizontal={false} />
              <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="subject" tick={axisTick} width={110} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={chartTooltip} formatter={(value) => [`${value} min`, 'Focus']} />
              <Bar dataKey="minutes" fill="#10b981" radius={[0, 8, 8, 0]} maxBarSize={18} />
            </BarChart>
          </ChartFrame>
        </Card>
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Tasks completed vs open</h2>
          <ChartFrame empty={!hasTasks} message="Create tasks to compare completed and open work.">
            <PieChart>
              <Pie data={taskData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3}>
                {taskData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index]} />)}
              </Pie>
              <Tooltip contentStyle={chartTooltip} />
            </PieChart>
          </ChartFrame>
          {hasTasks ? (
            <p className="mt-2 text-center text-sm text-slate-500">{data.tasks.completed} completed · {data.tasks.incomplete} still open</p>
          ) : null}
        </Card>
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Focus quality</h2>
          <p className="mb-3 text-sm text-slate-500">Average self-reported concentration on days you rated a session.</p>
          <ChartFrame empty={data.focusQuality.length === 0} message="Rate a completed focus session to see this trend.">
            <LineChart data={data.focusQuality}>
              <CartesianGrid stroke={chartGrid} vertical={false} />
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis domain={[1, 5]} tick={axisTick} axisLine={false} tickLine={false} width={28} />
              <Tooltip contentStyle={chartTooltip} />
              <Line type="monotone" dataKey="avgRating" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ChartFrame>
        </Card>
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Distraction breakdown</h2>
          <ChartFrame empty={data.distractions.length === 0} message="Logged distractions from the last 30 days appear here.">
            <BarChart data={data.distractions}>
              <CartesianGrid stroke={chartGrid} vertical={false} />
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={28} />
              <Tooltip contentStyle={chartTooltip} />
              <Bar dataKey="count" fill="#f43f5e" radius={[8, 8, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ChartFrame>
        </Card>
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <Card>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
    </Card>
  );
}

function ChartFrame({ empty, message, children }) {
  if (empty) return <EmptyState title="Not enough data" message={message} />;
  return <div className="h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}
