import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/Toast'

function getApiDetail(err: unknown): string | null {
  const ax = err as AxiosError<{ detail?: string }>
  return ax.response?.data?.detail ?? null
}

export function RegisterPage() {
  const { register } = useAuth()
  const { toast } = useToast()
  const nav = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string; form?: string }>({})

  const canSubmit = useMemo(
    () => !!email.trim() && password.length >= 6 && confirmPassword.length >= 6,
    [email, password, confirmPassword],
  )

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    const nextErrors: typeof errors = {}
    if (!email.trim()) nextErrors.email = 'Zadajte e-mail.'
    if (password.length < 6) nextErrors.password = 'Heslo musí mať aspoň 6 znakov.'
    if (confirmPassword !== password) nextErrors.confirm = 'Heslá sa nezhodujú.'
    if (Object.keys(nextErrors).length) return setErrors(nextErrors)

    try {
      setSubmitting(true)
      await register(email.trim(), password, confirmPassword)
      toast('success', 'Registrácia úspešná.')
      nav('/entries', { replace: true })
    } catch (err) {
      const detail = getApiDetail(err) ?? 'Registrácia zlyhala.'
      setErrors({ form: detail })
      toast('error', detail)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="w-full max-w-[420px]">
        <div className="mb-7 text-center">
          <div className="auth-title tracking-[0.02em]">
            OSOBNÝ DENNÍK B
          </div>
          <div className="auth-subtitle">
            Vytvoriť účet
          </div>
        </div>

        <div className="auth-card" style={{ padding: 'var(--space-8) var(--space-8)' }}>

          {errors.form ? (
            <div className="mb-4 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-300" style={{ marginBottom: 'var(--space-4)', paddingLeft: 'var(--space-3)', paddingRight: 'var(--space-3)', paddingTop: 'var(--space-2)', paddingBottom: 'var(--space-2)' }}>
              {errors.form}
            </div>
          ) : null}

          <form className="flex flex-col gap-4" onSubmit={onSubmit}>
            <div>
              <label className="mb-1 block text-sm text-[var(--text-secondary)]" style={{ marginBottom: 'var(--space-1)' }}>
                E-mail
              </label>
              <input
                className={['input', errors.email ? 'field-error' : ''].join(' ')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                autoComplete="email"
                style={{ height: 40 }}
              />
              {errors.email ? <div className="mt-1.5 text-xs text-[var(--c-danger)]" style={{ marginTop: 'var(--space-1)', fontSize: 'var(--text-xs)' }}>{errors.email}</div> : null}
            </div>

            <div>
              <label className="mb-1 block text-sm text-[var(--text-secondary)]" style={{ marginBottom: 'var(--space-1)' }}>
                Heslo
              </label>
              <input
                className={['input', errors.password ? 'field-error' : ''].join(' ')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                autoComplete="new-password"
                style={{ height: 40 }}
              />
              {errors.password ? (
                <div className="mt-1.5 text-xs text-[var(--c-danger)]" style={{ marginTop: 'var(--space-1)', fontSize: 'var(--text-xs)' }}>{errors.password}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm text-[var(--text-secondary)]" style={{ marginBottom: 'var(--space-1)' }}>
                Potvrdiť heslo
              </label>
              <input
                className={['input', errors.confirm ? 'field-error' : ''].join(' ')}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                type="password"
                autoComplete="new-password"
                style={{ height: 40 }}
              />
              {errors.confirm ? <div className="mt-1.5 text-xs text-[var(--c-danger)]" style={{ marginTop: 'var(--space-1)', fontSize: 'var(--text-xs)' }}>{errors.confirm}</div> : null}
            </div>

            <button
              disabled={!canSubmit || submitting}
              className="btn btn-primary"
              style={{ width: '100%', height: 40, justifyContent: 'center' }}
            >
              {submitting ? 'Registrujem…' : 'Zaregistrovať sa'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-[var(--text-secondary)]" style={{ marginTop: 'var(--space-5)' }}>
            Už máte účet?{' '}
            <Link className="text-[var(--c-info)] hover:underline" to="/login">
              Prihlásiť sa
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

