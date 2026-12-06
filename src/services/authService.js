import { hasSupabase, setRememberSession, supabase } from './supabase.js'

export async function signIn({ email, password, remember }) {
  if (!hasSupabase) return { error: new Error('Supabase is not configured.') }
  setRememberSession(remember)
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signUp({ name, email, password }) {
  if (!hasSupabase) return { error: new Error('Account registration requires Supabase configuration.') }
  return supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  })
}

export async function sendPasswordReset(email) {
  if (!hasSupabase) return { error: new Error('Password recovery requires Supabase configuration.') }
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/login`,
  })
}

export async function signOut() {
  if (!hasSupabase) {
    sessionStorage.removeItem('northstar-demo-auth')
    return { error: null }
  }
  return supabase.auth.signOut()
}

export async function updateProfile(name) {
  if (!hasSupabase) return { error: null, data: { user: { user_metadata: { full_name: name } } } }
  const result = await supabase.auth.updateUser({ data: { full_name: name } })
  if (result.error) return result
  const profile = await supabase.rpc('update_my_profile_name', { new_full_name: name })
  return profile.error ? { ...result, error: profile.error } : result
}