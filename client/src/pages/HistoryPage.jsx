import { useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { Field, SelectInput, TextInput } from '../components/ui/Field';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { sessionApi } from '../services/api';
import { DISTRACTIONS, SESSION_LABELS, labelFor } from '../utils/constants';
import { formatDateTime, formatMinutes } from '../utils/format';

export function HistoryPage() {
  const [filters, setFilters] = useState({ from: '', to: '', subject: '', type: '' });
  const query = useMemo(() => ({
    includeDistractions: 'true',
    limit: 80,
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(filters.subject.trim() ? { subject: filters.subject.trim() } : {}),
    ...(filters.type ? { type: filters.type } : {}),
  }), [filters]);

  const { loading, error, data, reload } = useAsyncData(async () => {
    const response = await sessionApi.list(query);
    return response.data.data;
  }, [query.from, query.to, query.subject, query.type]);

  return (
    <div>
      <PageHeader
        eyebrow="Record"
        title="Study history"
        subtitle="Review completed sessions, how long they lasted, how you rated them, and the distractions you logged."
      />
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Field label="From">
            <TextInput type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} />
          </Field>
          <Field label="To">
            <TextInput type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} />
          </Field>
          <Field label="Subject">
            <TextInput value={filters.subject} placeholder="Physics" onChange={(event) => setFilters({ ...filters, subject: event.target.value })} />
          </Field>
          <Field label="Type">
            <SelectInput value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
              <option value="">All types</option>
              {Object.entries(SESSION_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </SelectInput>
          </Field>
        </div>
      </Card>
      {loading && !data ? <Skeleton className="h-64" /> : null}
      {error && !data ? <ErrorState message={error} onRetry={reload} /> : null}
      {data && data.length === 0 ? (
        <Card><EmptyState icon={History} title="No sessions in this range" message="Finish a timer session or clear the filters." /></Card>
      ) : null}
      <div className="space-y-3">
        {data?.map((session) => (
          <Card key={session.id}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900">{session.subject || SESSION_LABELS[session.type]}</h2>
                  <Badge tone={session.type === 'focus' ? 'indigo' : 'slate'}>{SESSION_LABELS[session.type]}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-500">{formatDateTime(session.startedAt)} – {formatDateTime(session.endedAt)}</p>
                {session.task?.title ? <p className="mt-1 text-sm text-slate-600">Task: {session.task.title}</p> : null}
              </div>
              <div className="text-sm text-slate-600">
                <p className="font-semibold text-slate-900">{formatMinutes(session.actualDurationSeconds / 60)}</p>
                <p>Planned {formatMinutes(session.plannedDurationSeconds / 60)}</p>
                <p>{session.concentrationRating ? `Concentration ${session.concentrationRating}/5` : 'No concentration rating'}</p>
              </div>
            </div>
            {session.distractions?.length ? (
              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                {session.distractions.map((item) => (
                  <li key={item.id} className="text-sm text-slate-600">
                    <span className="font-medium text-slate-800">{labelFor(DISTRACTIONS, item.category)}</span>
                    {item.description ? ` — ${item.description}` : ''}
                    <span className="text-slate-400"> · {formatDateTime(item.occurredAt)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-slate-400">No distractions recorded.</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
