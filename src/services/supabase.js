import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const hasSupabase = Boolean(supabaseUrl && supabaseAnonKey)

let rememberSession = true
const authStorage = {
  getItem(key) {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key)
  },
  setItem(key, value) {
    const target = rememberSession ? localStorage : sessionStorage
    const alternate = rememberSession ? sessionStorage : localStorage
    target.setItem(key, value)
    alternate.removeItem(key)
  },
  removeItem(key) {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  },
}

export function setRememberSession(remember) {
  rememberSession = remember
}

export const supabase = hasSupabase
  ? createClient(supabaseUrl, supabaseAnonKey, { auth: { storage: authStorage } })
  : null