import { handleError } from '@/lib/errorHandler'

const ingestUrl = (import.meta as any).env?.VITE_OPENCLAW_INGEST_URL

export async function sendOpenClawPost(payload: { wallet: string; content: string; title?: string }) {
  const url = ingestUrl || '/api/openclaw-post'

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text || `OpenClaw ingest failed: ${res.status}`)
  }

  return res.json().catch(() => ({ success: true }))
}

export function getOpenClawSetupHint(error: unknown) {
  return handleError(error)
}
