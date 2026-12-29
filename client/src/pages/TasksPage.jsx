import { useMemo, useState } from 'react';
import { ListTodo, Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Field, SelectInput, TextArea, TextInput } from '../components/ui/Field';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui/Feedback';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { taskApi } from '../services/api';
import { PRIORITIES, TASK_STATUSES, labelFor } from '../utils/constants';
import { errorMessage, formatDateTime, toDateInput } from '../utils/format';

const emptyForm = {
  title: '',
  description: '',
  subject: '',
  priority: 'medium',
  status: 'pending',
  deadline: '',
  estimatedMinutes: '',
};

const priorityTone = { low: 'slate', medium: 'amber', high: 'rose' };
const statusTone = { pending: 'slate', in_progress: 'indigo', completed: 'emerald' };
const rank = { in_progress: 0, pending: 1, completed: 2 };

export function TasksPage() {
  const { push } = useToast();
  const [filters, setFilters] = useState({ status: '', priority: '', search: '' });
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removeId, setRemoveId] = useState(null);
  const [removing, setRemoving] = useState(false);

  const query = useMemo(() => {
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;
    if (filters.search.trim()) params.search = filters.search.trim();
    return params;
  }, [filters]);

  const { loading, error, data, reload } = useAsyncData(async () => {
    const response = await taskApi.list(query);
    return [...response.data.data].sort((a, b) => {
      const statusDelta = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
      if (statusDelta) return statusDelta;
      const aTime = a.deadline ? new Date(a.deadline).getTime() : Number.POSITIVE_INFINITY;
      const bTime = b.deadline ? new Date(b.deadline).getTime() : Number.POSITIVE_INFINITY;
      return aTime - bTime;
    });
  }, [query.status, query.priority, query.search]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(task) {
    setEditing(task);
    setForm({
      title: task.title,
      description: task.description || '',
      subject: task.subject || '',
      priority: task.priority,
      status: task.status,
      deadline: toDateInput(task.deadline),
      estimatedMinutes: task.estimatedMinutes ?? '',
    });
    setOpen(true);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
      estimatedMinutes: form.estimatedMinutes === '' ? null : Number(form.estimatedMinutes),
    };
    try {
      if (editing) await taskApi.update(editing.id, payload);
      else await taskApi.create(payload);
      setOpen(false);
      push({ type: 'success', message: editing ? 'Task updated.' : 'Task created.' });
      reload();
    } catch (err) {
      push({ type: 'error', message: errorMessage(err, 'Could not save the task') });
    } finally {
      setSaving(false);
    }
  }

  async function toggleComplete(task) {
    try {
      await taskApi.update(task.id, { status: task.status === 'completed' ? 'pending' : 'completed' });
      reload();
    } catch (err) {
      push({ type: 'error', message: errorMessage(err, 'Could not update the task') });
    }
  }

  async function confirmDelete() {
    setRemoving(true);
    try {
      await taskApi.remove(removeId);
      setRemoveId(null);
      push({ type: 'success', message: 'Task deleted.' });
      reload();
    } catch (err) {
      push({ type: 'error', message: errorMessage(err, 'Could not delete the task') });
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Planning"
        title="Tasks"
        subtitle="Keep study work in one list, with priority, subject, and a deadline."
        actions={<Button onClick={openCreate}><Plus size={16} /> New task</Button>}
      />

      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-3">
          <TextInput placeholder="Search title or subject" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
          <SelectInput value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
            <option value="">All statuses</option>
            {TASK_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </SelectInput>
          <SelectInput value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>
            <option value="">All priorities</option>
            {PRIORITIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </SelectInput>
        </div>
      </Card>

      {loading && !data ? <Skeleton className="h-64" /> : null}
      {error && !data ? <ErrorState message={error} onRetry={reload} /> : null}
      {data && data.length === 0 ? (
        <Card><EmptyState icon={ListTodo} title="No tasks match" message="Create a study task or loosen the filters." action={<Button onClick={openCreate}>Create a task</Button>} /></Card>
      ) : null}
      {data && data.length > 0 ? (
        <div className="space-y-3">
          {data.map((task) => (
            <Card key={task.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-indigo-600"
                  checked={task.status === 'completed'}
                  onChange={() => toggleComplete(task)}
                  aria-label={`Mark ${task.title} complete`}
                />
                <div>
                  <p className={`font-semibold text-slate-900 ${task.status === 'completed' ? 'line-through text-slate-400' : ''}`}>{task.title}</p>
                  <p className="mt-1 text-sm text-slate-500">{task.subject}{task.description ? ` · ${task.description}` : ''}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge tone={priorityTone[task.priority]}>{labelFor(PRIORITIES, task.priority)}</Badge>
                    <Badge tone={statusTone[task.status]}>{labelFor(TASK_STATUSES, task.status)}</Badge>
                    <span className={`text-xs font-medium ${task.deadline && new Date(task.deadline) < new Date() && task.status !== 'completed' ? 'text-rose-600' : 'text-slate-500'}`}>
                      {task.deadline ? formatDateTime(task.deadline) : 'No deadline'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => openEdit(task)}>Edit</Button>
                <Button variant="ghost" onClick={() => setRemoveId(task.id)}>Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      <Modal open={open} title={editing ? 'Edit task' : 'New task'} onClose={() => setOpen(false)}>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Title">
            <TextInput required minLength={2} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="Description">
            <TextArea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Subject">
              <TextInput value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder="Physics" />
            </Field>
            <Field label="Estimated minutes">
              <TextInput type="number" min="0" max="600" value={form.estimatedMinutes} onChange={(event) => setForm({ ...form, estimatedMinutes: event.target.value })} />
            </Field>
            <Field label="Priority">
              <SelectInput value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                {PRIORITIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </SelectInput>
            </Field>
            <Field label="Status">
              <SelectInput value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                {TASK_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </SelectInput>
            </Field>
          </div>
          <Field label="Deadline">
            <TextInput type="datetime-local" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save task</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(removeId)}
        title="Delete this task?"
        message="The task will be removed from your account. Past study sessions stay in your history."
        confirmLabel="Delete task"
        danger
        loading={removing}
        onConfirm={confirmDelete}
        onClose={() => setRemoveId(null)}
      />
    </div>
  );
}
