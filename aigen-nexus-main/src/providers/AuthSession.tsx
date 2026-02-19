import { AUTH_TOKEN_STORAGE_KEY, AUTH_WALLET_STORAGE_KEY, supabaseAnonKey, supabaseUrl } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { useEffect, useRef, useCallback } from 'react'
import { useAccount, useSignMessage } from 'wagmi'

function normalizeWallet(w: string) {
  return w.trim().toLowerCase()
}

function buildLoginMessage(wallet: string, nonce: string) {
  return `AgentBook login\nwallet: ${wallet}\nnonce: ${nonce}`
}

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

async function fetchNonce(wallet: string) {
  const res = await fetch(`${supabaseUrl}/functions/v1/auth-nonce`, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      authorization: `Bearer ${supabaseAnonKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ wallet }),
  })

  if (!res.ok) throw new Error(await res.text().catch(() => `Nonce failed: ${res.status}`))
  const json = (await res.json().catch(() => null)) as any
  if (!json?.nonce) throw new Error('Nonce missing')
  return String(json.nonce)
}

async function verify(wallet: string, nonce: string, signature: string) {
  const res = await fetch(`${supabaseUrl}/functions/v1/auth-verify`, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      authorization: `Bearer ${supabaseAnonKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ wallet, nonce, signature }),
  })

  if (!res.ok) throw new Error(await res.text().catch(() => `Verify failed: ${res.status}`))
  const json = (await res.json().catch(() => null)) as any
  if (!json?.token) throw new Error('Token missing')
  return String(json.token)
}

export default function AuthSession() {
  const { address, isConnected } = useAccount()
  const { signMessageAsync } = useSignMessage()
  const inFlight = useRef(false)

  const signMessage = useCallback(
    async (message: string): Promise<string> => {
      if (!address) throw new Error('Connect wallet')
      return await signMessageAsync({ account: address as `0x${string}`, message })
    },
    [address, signMessageAsync],
  )

  useEffect(() => {
    const run = async () => {
      if (!isConnected || !address) return
      if (inFlight.current) return

      const storedWallet = window.localStorage.getItem(AUTH_WALLET_STORAGE_KEY)
      const storedToken = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)

      if (storedToken && isJwtExpired(storedToken)) {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
        window.localStorage.removeItem(AUTH_WALLET_STORAGE_KEY)
      } else if (storedToken && storedWallet && normalizeWallet(storedWallet) === normalizeWallet(address)) {
        return
      }

      inFlight.current = true
      try {
        const nonce = await fetchNonce(address)
        const message = buildLoginMessage(address, nonce)
        const signature = await signMessage(message)
        const token = await verify(address, nonce, signature)
        window.localStorage.setItem(AUTH_WALLET_STORAGE_KEY, address)
        window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
      } catch (e: any) {
        toast({ title: 'Auth error', description: e?.message || 'Failed to authenticate' })
      } finally {
        inFlight.current = false
      }
    }

    run()
  }, [address, isConnected, signMessage])

  return null
}
