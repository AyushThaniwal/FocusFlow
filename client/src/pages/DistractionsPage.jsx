import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Zap } from 'lucide-react';
import { axisTick, chartGrid, chartTooltip } from '../components/Charts';
import { Button } from '../components/ui/Button';
import { Field, SelectInput, TextArea } from '../components/ui/Field';
import { Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { distractionApi, sessionApi } from '../services/api';
import { DISTRACTIONS, labelFor } from '../utils/constants';
import { errorMessage, formatDateTime } from '../utils/format';

export function DistractionsPage() {
  const { push } = useToast();
  const [form, setForm] = useState({ category: 'social_media', description: '', session: '' });
  const [saving, setSaving] = useState(false);
  const [removeId, setRemoveId] = useState(null);
  const [removing, setRemoving] = useState(false);

  const { loading, error, data, reload } = useAsyncData(async () => {
    const [distractions, sessions] = await Promise.all([
      distractionApi.list(),
      sessionApi.list({ type: 'focus', limit: 30 }),
    ]);
    return {
      items: distractions.data.data,
      stats: distractions.data.stats,
      sessions: sessions.data.data,
    };
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await distractionApi.create({
        category: form.category,
        description: form.description,
        session: form.session || null,
        occurredAt: new Date().toISOString(),
      });
      setForm({ category: 'social_media', description: '', session: '' });
      push({ type: 'success', message: 'Distraction recorded.' });
      reload();
    } catch (err) {
      push({ type: 'error', message: errorMessage(err, 'Could not save the distraction') });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setRemoving(true);
    try {
      await distractionApi.remove(removeId);
      setRemoveId(null);
      push({ type: 'success', message: 'Distraction removed.' });
      reload();
    } catch (err) {
      push({ type: 'error', message: errorMessage(err, 'Could not delete the distraction') });
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Self-report"
        title="Distraction tracker"
        subtitle="Log what pulled your attention. These records are yours to enter. Nothing is blocked in the browser."
      />
      {loading && !data ? <Skeleton className="h-64" /> : null}
      {error && !data ? <ErrorState message={error} onRetry={reload} /> : null}
      {data ? (
        <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Card>
            <h2 className="text-base font-semibold text-slate-900">Log a distraction</h2>
            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <Field label="Category">
                <SelectInput value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {DISTRACTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </SelectInput>
              </Field>
              <Field label="Description">
                <TextArea value={form.description} maxLength={300} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Optional" />
              </Field>
              <Field label="Study session">
                <SelectInput value={form.session} onChange={(event) => setForm({ ...form, session: event.target.value })}>
                  <option value="">Not linked</option>
                  {data.sessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {(session.subject || 'Focus')} · {formatDateTime(session.startedAt)}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Button type="submit" loading={saving} className="w-full">Save distraction</Button>
            </form>
          </Card>

          <div className="space-y-4">
            <Card>
              <h2 className="text-base font-semibold text-slate-900">Most common categories</h2>
              <p className="mt-1 text-sm text-slate-500">
                {data.stats.mostCommon
                  ? `${data.stats.mostCommon.label} is the most common category in your log (${data.stats.mostCommon.count} of ${data.stats.total}).`
                  : 'Log a few distractions to see which category shows up most.'}
              </p>
              {data.stats.byCategory.length === 0 ? (
                <EmptyState icon={Zap} title="No distractions yet" message="What you log during a timer session also appears here." />
              ) : (
                <div className="mt-4 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.stats.byCategory}>
                      <CartesianGrid stroke={chartGrid} vertical={false} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={28} />
                      <Tooltip contentStyle={chartTooltip} />
                      <Bar dataKey="count" fill="#0ea5e9" radius={[8, 8, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card>
              <h2 className="text-base font-semibold text-slate-900">Recent records</h2>
              <ul className="mt-4 divide-y divide-slate-100">
                {data.items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{labelFor(DISTRACTIONS, item.category)}</p>
                      <p className="text-sm text-slate-500">{item.description || 'No description'}</p>
                      <p className="text-xs text-slate-400">{formatDateTime(item.occurredAt)}{item.session ? ' · linked to a session' : ''}</p>
                    </div>
                    <button className="text-sm font-semibold text-rose-600" onClick={() => setRemoveId(item.id)}>Delete</button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      ) : null}
      <ConfirmDialog
        open={Boolean(removeId)}
        title="Delete this record?"
        message="This removes the distraction from your statistics."
        confirmLabel="Delete"
        danger
        loading={removing}
        onConfirm={confirmDelete}
        onClose={() => setRemoveId(null)}
      />
    </div>
  );
}
