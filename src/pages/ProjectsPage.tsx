import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Clock3,
  FolderKanban,
  ListTodo,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import {
  createProject,
  deleteProject,
  fetchAllTasks,
  fetchProjects,
  updateProject,
} from '@/lib/api'
import { PROJECT_COLORS, validateProject } from '@/lib/validation'
import { colorClasses } from '@/lib/colors'
import type { Project, ProjectColor, Task } from '@/lib/types'

interface ProjectFormState {
  name: string
  description: string
  color: ProjectColor
}

const emptyForm: ProjectFormState = { name: '', description: '', color: 'slate' }

interface Stats {
  projects: number
  tasks: number
  done: number
  inProgress: number
  overdue: number
}

export function ProjectsPage({ onOpenProject }: { onOpenProject: (id: string) => void }) {
  const { notify } = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [form, setForm] = useState<ProjectFormState>(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [projectRows, taskRows] = await Promise.all([fetchProjects(), fetchAllTasks()])
      setProjects(projectRows)
      setTasks(taskRows)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load your projects.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo<Stats>(() => {
    const today = new Date().toISOString().slice(0, 10)
    return {
      projects: projects.length,
      tasks: tasks.length,
      done: tasks.filter((t) => t.status === 'done').length,
      inProgress: tasks.filter((t) => t.status === 'in_progress').length,
      overdue: tasks.filter(
        (t) => t.status !== 'done' && t.due_date != null && t.due_date < today,
      ).length,
    }
  }, [projects, tasks])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setFieldErrors({})
    setModalOpen(true)
  }

  function openEdit(project: Project) {
    setEditing(project)
    setForm({
      name: project.name,
      description: project.description ?? '',
      color: project.color,
    })
    setFieldErrors({})
    setModalOpen(true)
    setMenuOpenId(null)
  }

  async function handleSave() {
    const result = validateProject(form)
    setFieldErrors(result.errors)
    if (!result.valid) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() ? form.description.trim() : null,
        color: form.color,
      }
      if (editing) {
        await updateProject(editing.id, payload)
        notify('Project updated.', 'success')
      } else {
        await createProject(payload)
        notify('Project created.', 'success')
      }
      setModalOpen(false)
      await load()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Something went wrong.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(project: Project) {
    if (
      !window.confirm(
        `Delete "${project.name}"? All of its tasks will be deleted too. This cannot be undone.`,
      )
    ) {
      return
    }
    setDeleting(project.id)
    try {
      await deleteProject(project.id)
      notify('Project deleted.', 'success')
      await load()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete project.', 'error')
    } finally {
      setDeleting(null)
      setMenuOpenId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Keep every initiative organized and moving forward.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
        >
          <Plus className="h-4 w-4" />
          New project
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading your workspace…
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
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={<FolderKanban className="h-4 w-4" />} label="Projects" value={stats.projects} />
            <StatCard icon={<ListTodo className="h-4 w-4" />} label="Total tasks" value={stats.tasks} />
            <StatCard icon={<CheckCircle2 className="h-4 w-4" />} label="Completed" value={stats.done} />
            <StatCard
              icon={<Clock3 className="h-4 w-4" />}
              label="Overdue"
              value={stats.overdue}
              tone={stats.overdue > 0 ? 'danger' : 'default'}
            />
          </div>

          {projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <FolderKanban className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">No projects yet</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
                Create your first project to start organizing tasks and tracking progress.
              </p>
              <button
                onClick={openCreate}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Create your first project
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => {
                const projectTasks = tasks.filter((t) => t.project_id === project.id)
                const done = projectTasks.filter((t) => t.status === 'done').length
                const pct = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0
                const color = colorClasses[project.color] ?? colorClasses.slate
                return (
                  <div
                    key={project.id}
                    className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button onClick={() => onOpenProject(project.id)} className="flex flex-1 items-start gap-3 text-left">
                        <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${color.dot}`} />
                        <span>
                          <span className="block font-semibold text-slate-900 group-hover:underline">
                            {project.name}
                          </span>
                          {project.description && (
                            <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-slate-500">
                              {project.description}
                            </span>
                          )}
                        </span>
                      </button>
                      <div className="relative">
                        <button
                          onClick={() => setMenuOpenId(menuOpenId === project.id ? null : project.id)}
                          aria-label={`Options for ${project.name}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                        >
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                        {menuOpenId === project.id && (
                          <div className="absolute right-0 top-9 z-10 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                            <button
                              onClick={() => openEdit(project)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                            >
                              <Pencil className="h-4 w-4" /> Edit project
                            </button>
                            <button
                              onClick={() => handleDelete(project)}
                              disabled={deleting === project.id}
                              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              {deleting === project.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenProject(project.id)}
                      className="mt-4 flex-1 text-left"
                      aria-label={`Open ${project.name}`}
                    >
                      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>
                          {done} of {projectTasks.length} tasks done
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${color.dot}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-400">
                        {projectTasks.filter((t) => t.status === 'in_progress').length} in progress
                      </span>
                      <button
                        onClick={() => onOpenProject(project.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
                      >
                        Open <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {editing ? 'Edit project' : 'New project'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editing ? 'Update the project details.' : 'Give your project a name and a color.'}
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
                <label htmlFor="project-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Name
                </label>
                <input
                  id="project-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Website redesign"
                  className={`w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200 ${fieldErrors.name ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                />
                {fieldErrors.name && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="project-description" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Description <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="project-description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  placeholder="What is this project about?"
                  className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                />
                {fieldErrors.description && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{fieldErrors.description}</p>
                )}
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Color</span>
                <div className="flex gap-2">
                  {PROJECT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm({ ...form, color })}
                      aria-label={`Use ${color} color`}
                      aria-pressed={form.color === color}
                      className={`h-8 w-8 rounded-full transition ${colorClasses[color].dot} ${form.color === color ? 'ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-110'}`}
                    />
                  ))}
                </div>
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
                {editing ? 'Save changes' : 'Create project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  tone = 'default',
}: {
  icon: React.ReactNode
  label: string
  value: number
  tone?: 'default' | 'danger'
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-slate-500">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p
        className={`mt-2 text-3xl font-bold tracking-tight ${
          tone === 'danger' && value > 0 ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        {value}
      </p>
    </div>
  )
}
