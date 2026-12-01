import type { ProjectColor, TaskPriority, TaskStatus } from './types'

export const PROJECT_COLORS: ProjectColor[] = [
  'slate',
  'blue',
  'emerald',
  'amber',
  'rose',
  'violet',
]

export const TASK_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']
export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']

export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function fail(errors: Record<string, string>): ValidationResult {
  return { valid: false, errors }
}

function isBlank(value: unknown): boolean {
  return typeof value !== 'string' || value.trim().length === 0
}

export function validateEmail(email: string): string | null {
  if (isBlank(email)) return 'Email is required.'
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address.'
  return null
}

export function validatePassword(password: string): string | null {
  if (isBlank(password)) return 'Password is required.'
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    return 'Password must include at least one letter and one number.'
  return null
}

export function validateProject(input: {
  name?: string
  description?: string | null
  color?: string
}): ValidationResult {
  const errors: Record<string, string> = {}

  if (isBlank(input.name)) {
    errors.name = 'Project name is required.'
  } else if (input.name!.trim().length > 60) {
    errors.name = 'Project name must be 60 characters or fewer.'
  }

  if (
    input.description != null &&
    input.description.trim().length > 500
  ) {
    errors.description = 'Description must be 500 characters or fewer.'
  }

  if (input.color !== undefined && !PROJECT_COLORS.includes(input.color as ProjectColor)) {
    errors.color = 'Choose a valid color.'
  }

  return Object.keys(errors).length > 0 ? fail(errors) : { valid: true, errors: {} }
}

export function validateTask(input: {
  title?: string
  notes?: string | null
  status?: string
  priority?: string
  due_date?: string | null
}): ValidationResult {
  const errors: Record<string, string> = {}

  if (isBlank(input.title)) {
    errors.title = 'Task title is required.'
  } else if (input.title!.trim().length > 120) {
    errors.title = 'Task title must be 120 characters or fewer.'
  }

  if (input.notes != null && input.notes.trim().length > 2000) {
    errors.notes = 'Notes must be 2000 characters or fewer.'
  }

  if (
    input.status !== undefined &&
    !TASK_STATUSES.includes(input.status as TaskStatus)
  ) {
    errors.status = 'Choose a valid status.'
  }

  if (
    input.priority !== undefined &&
    !TASK_PRIORITIES.includes(input.priority as TaskPriority)
  ) {
    errors.priority = 'Choose a valid priority.'
  }

  if (input.due_date != null && input.due_date !== '') {
    if (!DATE_RE.test(input.due_date) || Number.isNaN(Date.parse(input.due_date))) {
      errors.due_date = 'Due date must be a valid date (YYYY-MM-DD).'
    }
  }

  return Object.keys(errors).length > 0 ? fail(errors) : { valid: true, errors: {} }
}
