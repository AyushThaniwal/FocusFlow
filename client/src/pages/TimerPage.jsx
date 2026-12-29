import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Square } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Field, SelectInput, TextInput } from '../components/ui/Field';
import { Card, PageHeader } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useTimer } from '../context/TimerContext';
import { taskApi } from '../services/api';
import { DISTRACTIONS, SESSION_LABELS, labelFor } from '../utils/constants';
import { formatClock, formatDateTime } from '../utils/format';

const modes = [
  { id: 'focus', label: 'Focus' },
  { id: 'short_break', label: 'Short break' },
  { id: 'long_break', label: 'Long break' },
];

export function TimerPage() {
  const { user } = useAuth();
  const timerApi = useTimer();
  const timer = timerApi.timer;
  const [tasks, setTasks] = useState([]);
  const [custom, setCustom] = useState('');

  useEffect(() => {
    taskApi.list({ active: 'true' }).then((response) => setTasks(response.data.data)).catch(() => setTasks([]));
  }, []);

  useEffect(() => {
    if (timer) setCustom(String(Math.round(timer.plannedSeconds / 60)));
  }, [timer?.plannedSeconds, timer?.mode]);

  if (!timer) return null;

  const locked = timer.status !== 'idle' || timer.pending;
  const radius = 96;
  const circumference = 2 * Math.PI * radius;
  const progress = timer.plannedSeconds ? 1 - timer.remainingSeconds / timer.plannedSeconds : 0;
  const prefs = user?.preferences || {};

  return (
    <div>
      <PageHeader
        eyebrow="Pomodoro"
        title="Study timer"
        subtitle="Start a focus block, take a break, and rate your concentration when the session ends. The clock keeps running while you move around the app."
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
        <Card className="flex flex-col items-center px-6 py-8">
          <div className="mb-6 flex flex-wrap justify-center gap-2">
            {modes.map((mode) => (
              <button
                key={mode.id}
                disabled={locked}
                onClick={() => timerApi.setMode(mode.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${timer.mode === mode.id ? 'bg-[#0B1220] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <div className="relative h-64 w-64">
            <svg viewBox="0 0 220 220" className="h-full w-full -rotate-90">
              <circle cx="110" cy="110" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="12" />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-5xl font-semibold tracking-tight text-slate-900">{formatClock(timer.remainingSeconds)}</p>
              <p className="mt-1 text-sm text-slate-500">{SESSION_LABELS[timer.mode]}{timer.custom ? ' · custom' : ''}</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {timer.status === 'running' ? (
              <Button onClick={timerApi.pause}><Pause size={16} /> Pause</Button>
            ) : (
              <Button onClick={timerApi.start} disabled={Boolean(timer.pending)}><Play size={16} /> {timer.status === 'paused' ? 'Resume' : 'Start'}</Button>
            )}
            <Button variant="secondary" onClick={timerApi.reset} disabled={Boolean(timer.pending) || timer.status === 'idle'}><RotateCcw size={16} /> Reset</Button>
            <Button variant="dark" onClick={timerApi.finishEarly} disabled={timer.status === 'idle' || Boolean(timer.pending)}><Square size={16} /> Finish & save</Button>
          </div>
          <p className="mt-4 text-center text-xs text-slate-500">
            Defaults: {prefs.focusMinutes || 25}m focus, {prefs.shortBreakMinutes || 5}m short break, {prefs.longBreakMinutes || 15}m long break. A long break follows every {prefs.longBreakInterval || 4} focus sessions.
          </p>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="text-base font-semibold text-slate-900">Session details</h2>
            <div className="mt-4 space-y-4">
              <Field label="Custom minutes" hint="1 to 180. Applies to the current mode before you start.">
                <TextInput
                  type="number"
                  min="1"
                  max="180"
                  disabled={locked}
                  value={custom}
                  onChange={(event) => {
                    setCustom(event.target.value);
                    timerApi.setCustomMinutes(event.target.value);
                  }}
                />
              </Field>
              <Field label="Subject">
                <TextInput
                  disabled={locked}
                  value={timer.subject}
                  placeholder="Mathematics"
                  onChange={(event) => timerApi.setSubject(event.target.value)}
                />
              </Field>
              <Field label="Linked task">
                <SelectInput
                  disabled={locked}
                  value={timer.taskId}
                  onChange={(event) => {
                    const task = tasks.find((item) => item.id === event.target.value);
                    timerApi.setTaskId(event.target.value, task?.subject);
                  }}
                >
                  <option value="">None</option>
                  {tasks.map((task) => (
                    <option key={task.id} value={task.id}>{task.title}</option>
                  ))}
                </SelectInput>
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900">Distractions you notice</h2>
            <p className="mt-1 text-sm text-slate-500">This is a self-report. FocusFlow does not block websites.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {DISTRACTIONS.map((item) => (
                <button
                  key={item.value}
                  disabled={timer.status === 'idle'}
                  onClick={() => timerApi.addDistraction(item.value)}
                  className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:opacity-40"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <ul className="mt-4 space-y-3">
              {timer.distractions.length === 0 ? <li className="text-sm text-slate-500">None logged for this block.</li> : null}
              {timer.distractions.map((item, index) => (
                <li key={`${item.occurredAt}-${index}`} className="rounded-2xl bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-800">{labelFor(DISTRACTIONS, item.category)}</p>
                    <button className="text-xs font-semibold text-slate-500" onClick={() => timerApi.removeDistraction(index)}>Remove</button>
                  </div>
                  <p className="text-xs text-slate-500">{formatDateTime(item.occurredAt)}</p>
                  <TextInput
                    className="mt-2"
                    placeholder="Optional note"
                    value={item.description}
                    onChange={(event) => timerApi.updateDistraction(index, event.target.value)}
                  />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
