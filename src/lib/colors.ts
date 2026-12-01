import type { ProjectColor } from './types'

export const colorClasses: Record<ProjectColor, { dot: string; soft: string }> = {
  slate: { dot: 'bg-slate-500', soft: 'bg-slate-100' },
  blue: { dot: 'bg-blue-500', soft: 'bg-blue-100' },
  emerald: { dot: 'bg-emerald-500', soft: 'bg-emerald-100' },
  amber: { dot: 'bg-amber-500', soft: 'bg-amber-100' },
  rose: { dot: 'bg-rose-500', soft: 'bg-rose-100' },
  violet: { dot: 'bg-violet-500', soft: 'bg-violet-100' },
}
