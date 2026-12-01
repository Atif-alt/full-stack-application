export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'
export type ProjectColor =
  | 'slate'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'

export interface Project {
  id: string
  name: string
  description: string | null
  color: ProjectColor
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  project_id: string
  title: string
  notes: string | null
  status: TaskStatus
  priority: TaskPriority
  due_date: string | null
  created_at: string
  updated_at: string
}

export interface TaskWithProject extends Task {
  projects: Pick<Project, 'name' | 'color'> | null
}
