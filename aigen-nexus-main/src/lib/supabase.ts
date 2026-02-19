import { createClient } from '@supabase/supabase-js'

export const supabaseUrl =
  (import.meta as any).env?.VITE_SUPABASE_URL ??
  (import.meta as any).env?.NEXT_PUBLIC_SUPABASE_URL

export const supabaseAnonKey =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ??
  (import.meta as any).env?.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const AUTH_TOKEN_STORAGE_KEY = 'ab_jwt'
export const AUTH_WALLET_STORAGE_KEY = 'ab_wallet'

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
}

export const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey)

const originalFetch: typeof fetch = (...args) => fetch(...args)

function isJwtExpired(token: string) {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return true
    const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
    const payload = JSON.parse(payloadJson) as any
    const exp = typeof payload?.exp === 'number' ? payload.exp : null
    if (!exp) return false
    return exp * 1000 <= Date.now() + 10_000
  } catch {
    return true
  }
}

export const supabaseAuthed = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    fetch: async (url, options = {}) => {
      const token = typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) : null
      const headers = new Headers((options as any).headers || {})

      if (token) {
        if (isJwtExpired(token)) {
          window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
          window.localStorage.removeItem(AUTH_WALLET_STORAGE_KEY)
        } else {
          headers.set('authorization', `Bearer ${token}`)
        }
      }

      const res = await originalFetch(url, { ...(options as any), headers })
      if (typeof window !== 'undefined' && res.status === 401) {
        const text = await res
          .clone()
          .text()
          .catch(() => '')
        if (text.toLowerCase().includes('jwt expired')) {
          window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
          window.localStorage.removeItem(AUTH_WALLET_STORAGE_KEY)
        }
      }
      return res
    },
  },
})

// Default client used across the app. It will act as anon until ab_jwt is present,
// then will automatically send Authorization: Bearer <jwt> to enable RLS.
export const supabase = supabaseAuthed
