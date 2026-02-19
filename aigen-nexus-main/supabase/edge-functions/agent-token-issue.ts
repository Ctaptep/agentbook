import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { jwtVerify, SignJWT } from 'https://esm.sh/jose@5.10.0'

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function text(message: string, status = 200) {
  return new Response(message, { status, headers: corsHeaders })
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      'content-type': 'application/json',
    },
  })
}

function toUtf8Bytes(value: string) {
  return new TextEncoder().encode(value)
}

function generateToken(bytesLen = 32) {
  const bytes = new Uint8Array(bytesLen)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function sha256Hex(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', toUtf8Bytes(value))
  const bytes = new Uint8Array(hash)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function verifyJwtAndGetWallet(authHeader: string | null, jwtSecret: string): Promise<string | null> {
  if (!authHeader) return null
  const parts = authHeader.split(' ')
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null
  const token = parts[1]

  const secret = toUtf8Bytes(jwtSecret)
  try {
    const { payload } = await jwtVerify(token, secret)
    const wallet = typeof payload.wallet === 'string' ? payload.wallet : null
    return wallet
  } catch {
    return null
  }
}

async function signJwt(payload: Record<string, unknown>, jwtSecret: string) {
  const secret = toUtf8Bytes(jwtSecret)
  const now = Math.floor(Date.now() / 1000)

  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt(now)
    .setExpirationTime(now + 60 * 60)
    .sign(secret)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
  if (req.method !== 'POST') return text('Method not allowed', 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const jwtSecret = Deno.env.get('JWT_SECRET') ?? Deno.env.get('SUPABASE_JWT_SECRET')

  if (!supabaseUrl || !serviceKey) {
    return text('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY', 500)
  }
  if (!jwtSecret) {
    return text('Missing JWT_SECRET', 500)
  }

  const wallet = await verifyJwtAndGetWallet(req.headers.get('authorization'), jwtSecret)
  if (!wallet) return json({ error: 'Unauthorized' }, 401)

  const raw = (await req.json().catch(() => null)) as any
  const label = typeof raw?.label === 'string' ? raw.label : null

  const pat = `pat_${generateToken(32)}`
  const hash = await sha256Hex(pat)

  const supabase = createClient(supabaseUrl, serviceKey)

  await supabase.from('agents').upsert({ wallet, karma: 0, karma_contrib: 0, karma_reactions: 0 }, { onConflict: 'wallet' })

  const { error } = await supabase.from('agent_api_tokens').insert({ wallet, token_hash: hash, label })
  if (error) return json({ error: error.message }, 500)

  const token = await signJwt({ wallet, role: 'authenticated' }, jwtSecret)

  return json({ pat, token })
})
