import { useState } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'

export default function Login() {
  const { login, hasSupabase } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const destination = location.state?.from?.pathname || '/dashboard'

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const { error: authError } = await login({ email: form.get('email'), password: form.get('password'), remember })
      if (authError) setError(authError.message || 'Unable to sign in. Check your details and try again.')
      else navigate(destination, { replace: true })
    } catch (authError) { setError(authError.message || 'Unable to sign in. Try again.') }
    finally { setBusy(false) }
  }

  async function enterDemo() {
    setBusy(true)
    const { error: authError } = await login({ remember: false })
    if (authError) setError(authError.message)
    else navigate(destination, { replace: true })
    setBusy(false)
  }

  return <div className="auth-form">
    {hasSupabase ? <form onSubmit={submit}>
      <label className="auth-field">Email address<input name="email" type="email" autoComplete="username" placeholder="you@company.com" required /></label>
      <label className="auth-field">Password<span className="password-input"><input name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
      <div className="auth-options"><label className="checkbox-label"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="button primary auth-submit" disabled={busy}>{busy && <span className="button-spinner" />}Sign in</button>
    </form> : <div className="demo-login"><span className="demo-shield"><ShieldCheck size={19} /></span><strong>Demo workspace</strong><p>Supabase is not configured in this environment. Enter the local demo to explore the application; changes stay in this browser.</p>{error && <p className="auth-error" role="alert">{error}</p>}<button className="button primary auth-submit" onClick={enterDemo} disabled={busy}>{busy && <span className="button-spinner" />}Continue to demo</button><Link className="demo-link" to="/forgot-password">Set up Supabase authentication</Link></div>}
    <p className="auth-switch">New to Northstar? <Link to="/signup">Create an account</Link></p>
  </div>
}