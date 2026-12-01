import { useEffect, useState } from 'react'
import { CheckSquare, LogOut, Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { ToastProvider } from '@/context/ToastContext'
import { AuthScreen } from '@/pages/AuthScreen'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { ProjectDetailPage } from '@/pages/ProjectDetailPage'
import { fetchProjects } from '@/lib/api'
import type { Project } from '@/lib/types'

function Dashboard() {
  const { user, signOut, loading } = useAuth()
  const [openProjectId, setOpenProjectId] = useState<string | null>(null)

  const email = user?.email ?? ''

  function handleProjectDeleted() {
    setOpenProjectId(null)
  }

  async function handleSignOut() {
    setOpenProjectId(null)
    await signOut()
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  if (!user) return <AuthScreen />

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            onClick={() => setOpenProjectId(null)}
            className="flex items-center gap-2.5"
            aria-label="Go to projects home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900">
              <CheckSquare className="h-5 w-5 text-white" />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">TaskFlow</span>
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:block">{email}</span>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {openProjectId ? (
          <OpenProject
            projectId={openProjectId}
            onBack={() => setOpenProjectId(null)}
            onProjectDeleted={handleProjectDeleted}
          />
        ) : (
          <ProjectsPage onOpenProject={setOpenProjectId} />
        )}
      </main>
    </div>
  )
}

function OpenProject({
  projectId,
  onBack,
  onProjectDeleted,
}: {
  projectId: string
  onBack: () => void
  onProjectDeleted: () => void
}) {
  const [project, setProject] = useState<Project | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetchProjects()
      .then((projects) => {
        if (active) setProject(projects.find((p) => p.id === projectId) ?? null)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load project.')
      })
    return () => {
      active = false
    }
  }, [projectId])

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="font-medium text-rose-800">{error}</p>
        <button
          onClick={onBack}
          className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
        >
          Back to projects
        </button>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading project…
      </div>
    )
  }

  return <ProjectDetailPage project={project} onBack={onBack} onProjectDeleted={onProjectDeleted} />
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Dashboard />
      </ToastProvider>
    </AuthProvider>
  )
}
