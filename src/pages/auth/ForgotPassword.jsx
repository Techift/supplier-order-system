import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordReset } from '../../services/authService.js'
import { useAuth } from '../../hooks/useAuth.js'

export default function ForgotPassword() {
  const { hasSupabase } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setSuccess('')
    const email = new FormData(event.currentTarget).get('email')
    try {
      const { error: resetError } = await sendPasswordReset(email)
      if (resetError) setError(resetError.message)
      else setSuccess('If an account exists for that email, a password reset link is on its way.')
    } catch (resetError) { setError(resetError.message || 'Unable to send the reset email.') }
    finally { setBusy(false) }
  }

  return <div className="auth-form"><form onSubmit={submit}><label className="auth-field">Email address<input name="email" type="email" autoComplete="email" placeholder="you@company.com" required disabled={!hasSupabase} /></label>{!hasSupabase && <p className="auth-info">Password recovery is unavailable until Supabase is configured.</p>}{error && <p className="auth-error" role="alert">{error}</p>}{success && <p className="auth-success" role="status">{success}</p>}<button className="button primary auth-submit" disabled={busy || !hasSupabase}>{busy && <span className="button-spinner" />}Send reset link</button></form><p className="auth-switch"><Link to="/login">Back to sign in</Link></p></div>
}