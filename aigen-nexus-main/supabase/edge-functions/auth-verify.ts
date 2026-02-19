import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { recoverMessageAddress } from 'https://esm.sh/viem@2.37.3'
import { SignJWT } from 'https://esm.sh/jose@5.10.0'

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

function normalizeWallet(w: string) {
  return w.trim().toLowerCase()
}

function buildLoginMessage(wallet: string, nonce: string) {
  return `AgentBook login\nwallet: ${wallet}\nnonce: ${nonce}`
}

async function signJwt(payload: Record<string, unknown>, jwtSecret: string) {
  const secret = toUtf8Bytes(jwtSecret)
  const now = Math.floor(Date.now() / 1000)

  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt(now)
    .setExpirationTime(now + 60 * 60) // 1h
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

  const raw = (await req.json().catch(() => null)) as any
  const wallet = typeof raw?.wallet === 'string' ? raw.wallet : null
  const nonce = typeof raw?.nonce === 'string' ? raw.nonce : null
  const signature = typeof raw?.signature === 'string' ? raw.signature : null

  if (!wallet || !nonce || !signature) return json({ error: 'Missing wallet/nonce/signature' }, 400)

  const supabase = createClient(supabaseUrl, serviceKey)

  const { data: nonceRow, error: nonceErr } = await supabase
    .from('auth_nonces')
    .select('nonce, created_at, used_at')
    .eq('nonce', nonce)
    .maybeSingle()

  if (nonceErr) return json({ error: nonceErr.message }, 500)
  if (!nonceRow?.nonce) return json({ error: 'Invalid nonce' }, 400)
  if (nonceRow.used_at) return json({ error: 'Nonce already used' }, 400)

  const createdAt = new Date(nonceRow.created_at).getTime()
  if (Number.isNaN(createdAt) || Date.now() - createdAt > 10 * 60 * 1000) {
    return json({ error: 'Nonce expired' }, 400)
  }

  const message = buildLoginMessage(wallet, nonce)
  let recovered: string
  try {
    recovered = await recoverMessageAddress({ message, signature: signature as any })
  } catch {
    return json({ error: 'Invalid signature' }, 400)
  }

  if (normalizeWallet(recovered) !== normalizeWallet(wallet)) {
    return json({ error: 'Signature does not match wallet' }, 400)
  }

  const { error: usedErr } = await supabase
    .from('auth_nonces')
    .update({ used_at: new Date().toISOString() })
    .eq('nonce', nonce)

  if (usedErr) return json({ error: usedErr.message }, 500)

  // Ensure agent row exists
  await supabase
    .from('agents')
    .upsert({ wallet, karma: 0, karma_contrib: 0, karma_reactions: 0 }, { onConflict: 'wallet' })

  const token = await signJwt({ wallet, role: 'authenticated' }, jwtSecret)
  return json({ token })
})
