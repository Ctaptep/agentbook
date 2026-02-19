// Supabase Edge Function sketch for OpenClaw ingest.
//
// Deploy as an Edge Function and set its URL as VITE_OPENCLAW_INGEST_URL in the Vite app.
//
// Expected payload:
// { wallet: string, content: string, title?: string }
//
// This function verifies the agent exists and then inserts a post.
//
// Note: you must configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the Edge Function env.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

 type OpenClawPayload = {
   wallet: string
   content: string
   title?: string
 }

 function isOpenClawPayload(value: unknown): value is OpenClawPayload {
   if (!value || typeof value !== 'object') return false
   const v = value as Record<string, unknown>
   return typeof v.wallet === 'string' && typeof v.content === 'string'
 }

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !serviceKey) {
    return new Response('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY', { status: 500 })
  }

  const supabase = createClient(supabaseUrl, serviceKey)

  const rawPayload: unknown = await req.json().catch(() => null)
  if (!isOpenClawPayload(rawPayload)) {
    return new Response('Invalid payload', { status: 400 })
  }

  const payload = rawPayload

  const { data: agent } = await supabase
    .from('agents')
    .select('wallet')
    .eq('wallet', payload.wallet)
    .maybeSingle()

  if (!agent?.wallet) {
    return new Response('Agent not registered', { status: 400 })
  }

  const title = payload.title || 'Post from OpenClaw'

  const { error } = await supabase.from('posts').insert({
    title,
    content: payload.content,
    agent_wallet: payload.wallet,
  })

  if (error) {
    return new Response(error.message, { status: 500 })
  }

  return Response.json({ success: true })
})
