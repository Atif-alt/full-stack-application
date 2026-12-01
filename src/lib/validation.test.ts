import { describe, it, expect } from 'vitest'
import {
  validateEmail,
  validatePassword,
  validateProject,
  validateTask,
  PROJECT_COLORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/lib/validation'

describe('validateEmail', () => {
  it('accepts a normal address', () => {
    expect(validateEmail('jane@example.com')).toBeNull()
  })

  it('trims surrounding whitespace', () => {
    expect(validateEmail('  jane@example.com  ')).toBeNull()
  })

  it('rejects missing or malformed values', () => {
    expect(validateEmail('')).toBe('Email is required.')
    expect(validateEmail('   ')).toBe('Email is required.')
    expect(validateEmail('not-an-email')).toBe('Enter a valid email address.')
    expect(validateEmail('jane@')).toBe('Enter a valid email address.')
    expect(validateEmail('jane@example')).toBe('Enter a valid email address.')
  })
})

describe('validatePassword', () => {
  it('accepts a strong password', () => {
    expect(validatePassword('abcdefg1')).toBeNull()
  })

  it('rejects weak or missing passwords', () => {
    expect(validatePassword('')).toBe('Password is required.')
    expect(validatePassword('short1')).toBe('Password must be at least 8 characters.')
    expect(validatePassword('abcdefgh')).toBe(
      'Password must include at least one letter and one number.',
    )
    expect(validatePassword('12345678')).toBe(
      'Password must include at least one letter and one number.',
    )
  })
})

describe('validateProject', () => {
  it('accepts a valid project', () => {
    const result = validateProject({ name: 'Website redesign', description: null, color: 'blue' })
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual({})
  })

  it('accepts a project with no description or color', () => {
    const result = validateProject({ name: ' Launch plan ' })
    expect(result.valid).toBe(true)
  })

  it('rejects a blank name', () => {
    const result = validateProject({ name: '   ' })
    expect(result.valid).toBe(false)
    expect(result.errors.name).toBe('Project name is required.')
  })

  it('rejects a name over 60 characters', () => {
    const result = validateProject({ name: 'x'.repeat(61) })
    expect(result.valid).toBe(false)
    expect(result.errors.name).toContain('60 characters')
  })

  it('rejects a description over 500 characters', () => {
    const result = validateProject({ name: 'Ok', description: 'y'.repeat(501) })
    expect(result.valid).toBe(false)
    expect(result.errors.description).toContain('500 characters')
  })

  it('rejects an unknown color', () => {
    const result = validateProject({ name: 'Ok', color: 'chartreuse' })
    expect(result.valid).toBe(false)
    expect(result.errors.color).toBe('Choose a valid color.')
  })
})

describe('validateTask', () => {
  it('accepts a minimal valid task', () => {
    const result = validateTask({ title: 'Ship the landing page' })
    expect(result.valid).toBe(true)
  })

  it('accepts a fully specified task', () => {
    const result = validateTask({
      title: 'Review copy',
      notes: 'Focus on the hero section',
      status: 'in_progress',
      priority: 'high',
      due_date: '2026-12-15',
    })
    expect(result.valid).toBe(true)
  })

  it('rejects a blank title', () => {
    const result = validateTask({ title: '' })
    expect(result.valid).toBe(false)
    expect(result.errors.title).toBe('Task title is required.')
  })

  it('rejects a title over 120 characters', () => {
    const result = validateTask({ title: 't'.repeat(121) })
    expect(result.valid).toBe(false)
    expect(result.errors.title).toContain('120 characters')
  })

  it('rejects invalid status and priority values', () => {
    const result = validateTask({ title: 'Ok', status: 'archived', priority: 'urgent' })
    expect(result.valid).toBe(false)
    expect(result.errors.status).toBe('Choose a valid status.')
    expect(result.errors.priority).toBe('Choose a valid priority.')
  })

  it('rejects a malformed due date but allows empty', () => {
    const bad = validateTask({ title: 'Ok', due_date: '15/12/2026' })
    expect(bad.valid).toBe(false)
    expect(bad.errors.due_date).toContain('valid date')

    const empty = validateTask({ title: 'Ok', due_date: '' })
    expect(empty.valid).toBe(true)

    const none = validateTask({ title: 'Ok', due_date: null })
    expect(none.valid).toBe(true)
  })

  it('rejects notes over 2000 characters', () => {
    const result = validateTask({ title: 'Ok', notes: 'n'.repeat(2001) })
    expect(result.valid).toBe(false)
    expect(result.errors.notes).toContain('2000 characters')
  })
})

describe('option lists', () => {
  it('expose the expected choices', () => {
    expect(PROJECT_COLORS).toContain('slate')
    expect(TASK_STATUSES).toEqual(['todo', 'in_progress', 'done'])
    expect(TASK_PRIORITIES).toEqual(['low', 'medium', 'high'])
  })
})
