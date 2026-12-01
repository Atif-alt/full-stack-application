import { supabase } from './supabase'
import type { Project, Task, TaskPriority, TaskStatus } from './types'

export async function fetchProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(friendlyDbError(error.message))
  return data ?? []
}

export async function createProject(input: {
  name: string
  description: string | null
  color: Project['color']
}): Promise<Project> {
  const { data, error } = await supabase
    .from('projects')
    .insert({ name: input.name, description: input.description, color: input.color })
    .select()
    .single()
  if (error) throw new Error(friendlyDbError(error.message))
  return data
}

export async function updateProject(
  id: string,
  input: { name: string; description: string | null; color: Project['color'] },
): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .update({ name: input.name, description: input.description, color: input.color })
    .eq('id', id)
  if (error) throw new Error(friendlyDbError(error.message))
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) throw new Error(friendlyDbError(error.message))
}

export async function fetchTasks(projectId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(friendlyDbError(error.message))
  return data ?? []
}

export async function fetchAllTasks(): Promise<Task[]> {
  const { data, error } = await supabase.from('tasks').select('*')
  if (error) throw new Error(friendlyDbError(error.message))
  return data ?? []
}

export async function createTask(input: {
  projectId: string
  title: string
  notes: string | null
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
}): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      project_id: input.projectId,
      title: input.title,
      notes: input.notes,
      status: input.status,
      priority: input.priority,
      due_date: input.dueDate,
    })
    .select()
    .single()
  if (error) throw new Error(friendlyDbError(error.message))
  return data
}

export async function updateTask(
  id: string,
  input: {
    title: string
    notes: string | null
    status: TaskStatus
    priority: TaskPriority
    dueDate: string | null
  },
): Promise<void> {
  const { error } = await supabase
    .from('tasks')
    .update({
      title: input.title,
      notes: input.notes,
      status: input.status,
      priority: input.priority,
      due_date: input.dueDate,
    })
    .eq('id', id)
  if (error) throw new Error(friendlyDbError(error.message))
}

export async function setTaskStatus(id: string, status: TaskStatus): Promise<void> {
  const { error } = await supabase.from('tasks').update({ status }).eq('id', id)
  if (error) throw new Error(friendlyDbError(error.message))
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) throw new Error(friendlyDbError(error.message))
}

function friendlyDbError(message: string): string {
  if (message.includes('permission denied') || message.includes('row-level security')) {
    return 'You do not have permission to do that. Please sign in again.'
  }
  if (message.includes('duplicate key')) {
    return 'That value already exists.'
  }
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
    return 'Network error. Check your connection and try again.'
  }
  return message
}
