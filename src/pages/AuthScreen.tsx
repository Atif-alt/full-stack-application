import { useState, type FormEvent } from 'react'
import {
  CheckSquare,
  Loader2,
  Lock,
  Mail,
  ArrowRight,
  UserPlus,
  LogIn,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { validateEmail, validatePassword, type ValidationResult } from '@/lib/validation'

export function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const { notify } = useToast()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function validate(): ValidationResult {
    const errors: Record<string, string> = {}
    const emailError = validateEmail(email)
    const passwordError = validatePassword(password)
    if (emailError) errors.email = emailError
    if (passwordError) errors.password = passwordError
    return Object.keys(errors).length
      ? { valid: false, errors }
      : { valid: true, errors: {} }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const result = validate()
    setFieldErrors(result.errors)
    if (!result.valid) return

    setSubmitting(true)
    try {
      const { error } =
        mode === 'signin'
          ? await signIn(email.trim(), password)
          : await signUp(email.trim(), password)
      if (error) {
        setFormError(error)
      } else if (mode === 'signup') {
        notify('Account created. Welcome to TaskFlow!', 'success')
      } else {
        notify('Signed in successfully.', 'success')
      }
    } catch {
      setFormError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function switchMode() {
    setMode(mode === 'signin' ? 'signup' : 'signin')
    setFormError(null)
    setFieldErrors({})
  }

  const inputBase =
    'w-full rounded-lg border bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200'

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 shadow-lg">
            <CheckSquare className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">TaskFlow</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Organize projects, track tasks, and see your progress at a glance.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">
            {mode === 'signin' ? 'Sign in to your account' : 'Create your account'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'signin'
              ? 'Welcome back. Enter your details below.'
              : 'Sign up in seconds with just an email and password.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`${inputBase} ${fieldErrors.email ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signin' ? 'Your password' : '8+ characters, one letter and one number'}
                  className={`${inputBase} ${fieldErrors.password ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                />
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">{fieldErrors.password}</p>
              )}
            </div>

            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === 'signin' ? (
                <LogIn className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {submitting
                ? 'Please wait…'
                : mode === 'signin'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          <button
            onClick={switchMode}
            className="mt-5 flex w-full items-center justify-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            {mode === 'signin' ? (
              <>
                New here? Create an account
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            ) : (
              'Already have an account? Sign in'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
