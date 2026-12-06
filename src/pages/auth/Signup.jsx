import { useState } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'

export default function Signup() {
  const { register, hasSupabase } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const password = String(form.get('password'))
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Use at least 8 characters, including uppercase, lowercase, and a number.')
      return
    }
    if (password !== form.get('confirmPassword')) { setError('Passwords do not match.'); return }
    setBusy(true)
    try {
      const { data, error: signupError } = await register({ name, email: form.get('email'), password })
      if (signupError) setError(signupError.message)
      else if (data.session) navigate('/dashboard', { replace: true })
      else setSuccess('Account created. Check your email to verify your address before signing in.')
    } catch (signupError) { setError(signupError.message || 'Unable to create your account.') }
    finally { setBusy(false) }
  }

  return <div className="auth-form">
    {hasSupabase ? <form onSubmit={submit}>
      <label className="auth-field">Full name<input name="name" autoComplete="name" placeholder="Your name" required maxLength={100} /></label>
      <label className="auth-field">Email address<input name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></label>
      <label className="auth-field">Password<span className="password-input"><input name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" minLength={8} required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
      <label className="auth-field">Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" placeholder="Enter your password again" required /></label>
      <p className="password-hint"><ShieldCheck size={14} /> Use uppercase, lowercase, and a number.</p>
      {error && <p className="auth-error" role="alert">{error}</p>}{success && <p className="auth-success" role="status">{success}</p>}
      <button className="button primary auth-submit" disabled={busy}>{busy && <span className="button-spinner" />}Create account</button>
    </form> : <div className="demo-login"><span className="demo-shield"><ShieldCheck size={19} /></span><strong>Supabase connection required</strong><p>Account registration is disabled until this app is connected to your Supabase project. Configure the environment variables and schema to enable secure accounts.</p><Link className="button primary auth-submit" to="/login">Continue to demo</Link></div>}
    <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
  </div>
}