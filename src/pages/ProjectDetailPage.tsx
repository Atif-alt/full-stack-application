import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Loader2,
  Pencil,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import {
  createTask,
  deleteProject,
  deleteTask,
  fetchTasks,
  setTaskStatus,
  updateTask,
} from '@/lib/api'
import { TASK_PRIORITIES, TASK_STATUSES, validateTask } from '@/lib/validation'
import type { Project, Task, TaskPriority, TaskStatus } from '@/lib/types'
import { colorClasses } from '@/lib/colors'

interface TaskFormState {
  title: string
  notes: string
  status: TaskStatus
  priority: TaskPriority
  due_date: string
}

const emptyForm: TaskFormState = {
  title: '',
  notes: '',
  status: 'todo',
  priority: 'medium',
  due_date: '',
}

const statusMeta: Record<TaskStatus, { label: string; icon: typeof CircleDot; classes: string }> = {
  todo: { label: 'To do', icon: CircleDot, classes: 'bg-slate-100 text-slate-600' },
  in_progress: { label: 'In progress', icon: Timer, classes: 'bg-blue-100 text-blue-700' },
  done: { label: 'Done', icon: CheckCircle2, classes: 'bg-emerald-100 text-emerald-700' },
}

const priorityMeta: Record<TaskPriority, { label: string; classes: string }> = {
  low: { label: 'Low', classes: 'bg-slate-100 text-slate-600' },
  medium: { label: 'Medium', classes: 'bg-amber-100 text-amber-700' },
  high: { label: 'High', classes: 'bg-rose-100 text-rose-700' },
}

interface Props {
  project: Project
  onBack: () => void
  onProjectDeleted: () => void
}

export function ProjectDetailPage({ project, onBack, onProjectDeleted }: Props) {
  const { notify } = useToast()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [form, setForm] = useState<TaskFormState>(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      setTasks(await fetchTasks(project.id))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load tasks.')
    } finally {
      setLoading(false)
    }
  }, [project.id])

  useEffect(() => {
    load()
  }, [load])

  const counts = useMemo(() => {
    const done = tasks.filter((t) => t.status === 'done').length
    return {
      total: tasks.length,
      done,
      pct: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    }
  }, [tasks])

  function openCreate() {
    setEditing(null)
    setForm({ ...emptyForm, status: 'todo' })
    setFieldErrors({})
    setModalOpen(true)
  }

  function openEdit(task: Task) {
    setEditing(task)
    setForm({
      title: task.title,
      notes: task.notes ?? '',
      status: task.status,
      priority: task.priority,
      due_date: task.due_date ?? '',
    })
    setFieldErrors({})
    setModalOpen(true)
  }

  async function handleSave() {
    const result = validateTask(form)
    setFieldErrors(result.errors)
    if (!result.valid) return
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        notes: form.notes.trim() ? form.notes.trim() : null,
        status: form.status,
        priority: form.priority,
        dueDate: form.due_date ? form.due_date : null,
      }
      if (editing) {
        await updateTask(editing.id, payload)
        notify('Task updated.', 'success')
      } else {
        await createTask({ ...payload, projectId: project.id })
        notify('Task added.', 'success')
      }
      setModalOpen(false)
      await load()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Something went wrong.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleCycleStatus(task: Task) {
    const order: TaskStatus[] = ['todo', 'in_progress', 'done']
    const next = order[(order.indexOf(task.status) + 1) % order.length]
    setBusyTaskId(task.id)
    try {
      await setTaskStatus(task.id, next)
      setTasks((current) =>
        current.map((t) => (t.id === task.id ? { ...t, status: next } : t)),
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update task.', 'error')
    } finally {
      setBusyTaskId(null)
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Delete task "${task.title}"? This cannot be undone.`)) return
    setDeletingId(task.id)
    try {
      await deleteTask(task.id)
      notify('Task deleted.', 'success')
      await load()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete task.', 'error')
    } finally {
      setDeletingId(null)
    }
  }

  async function handleDeleteProject() {
    if (
      !window.confirm(
        `Delete the project "${project.name}" and all of its tasks? This cannot be undone.`,
      )
    ) {
      return
    }
    try {
      await deleteProject(project.id)
      notify('Project deleted.', 'success')
      onProjectDeleted()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete project.', 'error')
    }
  }

  const color = colorClasses[project.color] ?? colorClasses.slate

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        All projects
      </button>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className={`mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full ${color.dot}`} />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{project.name}</h1>
              {project.description && (
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
                  {project.description}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDeleteProject}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              Delete project
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Add task
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${color.dot}`}
              style={{ width: `${counts.pct}%` }}
            />
          </div>
          <span className="text-sm font-medium text-slate-500">
            {counts.done} of {counts.total} done ({counts.pct}%)
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading tasks…
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="font-medium text-rose-800">{loadError}</p>
          <button
            onClick={load}
            className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            Try again
          </button>
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-4 text-lg font-semibold text-slate-900">No tasks yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
            Break this project down into tasks and start making progress.
          </p>
          <button
            onClick={openCreate}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add your first task
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {tasks.map((task) => {
            const meta = statusMeta[task.status]
            const prio = priorityMeta[task.priority]
            const overdue =
              task.status !== 'done' && task.due_date != null && task.due_date < new Date().toISOString().slice(0, 10)
            const StatusIcon = meta.icon
            return (
              <li
                key={task.id}
                className="group flex flex-wrap items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 sm:flex-nowrap sm:items-center"
              >
                <button
                  onClick={() => handleCycleStatus(task)}
                  disabled={busyTaskId === task.id}
                  aria-label={`Move "${task.title}" to next status`}
                  className="mt-0.5 rounded-full p-1 text-slate-300 transition hover:scale-110 hover:text-slate-500 disabled:opacity-50 sm:mt-0"
                >
                  {busyTaskId === task.id ? (
                    <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                  ) : task.status === 'done' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : task.status === 'in_progress' ? (
                    <Timer className="h-5 w-5 text-blue-500" />
                  ) : (
                    <CircleDot className="h-5 w-5" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`font-medium leading-snug ${
                      task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.notes && (
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">{task.notes}</p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${meta.classes}`}>
                      <StatusIcon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${prio.classes}`}>
                      {prio.label} priority
                    </span>
                    {task.due_date && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          overdue ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <CalendarDays className="h-3 w-3" />
                        {overdue ? 'Overdue · ' : 'Due '}
                        {task.due_date}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(task)}
                    aria-label={`Edit "${task.title}"`}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(task)}
                    disabled={deletingId === task.id}
                    aria-label={`Delete "${task.title}"`}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    {deletingId === task.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {editing ? 'Edit task' : 'Add task'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editing ? 'Update the task details.' : `New task for ${project.name}.`}
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="task-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Review homepage copy"
                  className={`w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200 ${fieldErrors.title ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                />
                {fieldErrors.title && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{fieldErrors.title}</p>
                )}
              </div>

              <div>
                <label htmlFor="task-notes" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Notes <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="task-notes"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  placeholder="Any details or context."
                  className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                />
                {fieldErrors.notes && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{fieldErrors.notes}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="task-status" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Status
                  </label>
                  <select
                    id="task-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusMeta[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="task-priority" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {priorityMeta[p].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="task-due" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Due date <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="task-due"
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                />
                {fieldErrors.due_date && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{fieldErrors.due_date}</p>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? 'Save changes' : 'Add task'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
