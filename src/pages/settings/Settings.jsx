import { useState } from 'react'
import { Check, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'

export default function SettingsPage({ user, role }) {
  const { saveProfile, hasSupabase } = useAuth()
  const [name, setName] = useState(user?.user_metadata?.full_name || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setBusy(true); setMessage(''); setError('')
    const result = await saveProfile(name.trim())
    if (result.error) setError(result.error.message)
    else setMessage('Profile updated')
    setBusy(false)
  }
  return <><div className="page-heading module-heading"><div><p className="eyebrow">WORKSPACE</p><h1>Settings</h1><p className="muted">Manage your profile and account access.</p></div></div><section className="settings-panel"><div className="settings-heading"><span><UserRound size={18} /></span><div><h2>Profile</h2><p>Personal details for your workspace account.</p></div></div><form className="settings-form" onSubmit={submit}><label className="field">Full name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required disabled={!hasSupabase} /></label><label className="field">Email address<input value={user?.email || ''} readOnly /></label><div className="settings-access"><ShieldCheck size={17} /><div><strong>Access role</strong><small>{hasSupabase ? role || 'Staff member' : 'Demo administrator'}</small></div><span className="status status-approved"><i />{role || 'Admin'}</span></div>{error && <p className="auth-error">{error}</p>}{message && <p className="auth-success"><Check size={14} />{message}</p>}<button className="button primary" disabled={!hasSupabase || busy}>{busy && <span className="button-spinner" />}Save profile</button>{!hasSupabase && <p className="auth-info">Connect Supabase to enable account profile editing.</p>}</form></section></>
}