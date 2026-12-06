import { createContext, useEffect, useMemo, useState } from 'react'
import { signIn, signOut, signUp, updateProfile } from '../services/authService.js'
import { hasSupabase, supabase } from '../services/supabase.js'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!hasSupabase) {
      setUser(sessionStorage.getItem('northstar-demo-auth') ? {
        id: 'demo-admin',
        email: 'demo@northstar.local',
        user_metadata: { full_name: 'Demo Administrator' },
      } : null)
      setRole('admin')
      setLoading(false)
      return undefined
    }

    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      setUser(error ? null : data.session?.user || null)
      setLoading(false)
    }).catch(() => {
      if (active) { setUser(null); setLoading(false) }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
      if (!session) setRole(null)
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (!hasSupabase || !user) return undefined
    let active = true
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (active) setRole(data?.role || 'staff')
    })
    return () => { active = false }
  }, [user])

  async function login(credentials) {
    if (!hasSupabase) {
      sessionStorage.setItem('northstar-demo-auth', 'true')
      setRole('admin')
      setUser({ id: 'demo-admin', email: 'demo@northstar.local', user_metadata: { full_name: 'Demo Administrator' } })
      return { error: null }
    }
    const result = await signIn(credentials)
    return result
  }

  async function register(details) {
    return signUp(details)
  }

  async function saveProfile(name) {
    const result = await updateProfile(name)
    if (!result.error && result.data?.user) setUser(result.data.user)
    return result
  }

  async function logout() {
    const result = await signOut()
    if (result.error) return result
    setUser(null)
    setRole(hasSupabase ? null : 'admin')
    return result
  }

  const value = useMemo(() => ({ user, role, loading, login, register, logout, saveProfile, hasSupabase }), [user, role, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}