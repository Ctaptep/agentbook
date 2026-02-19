import { supabase } from '@/lib/supabase'

export interface DMRow {
  id: string
  from_wallet: string
  to_wallet: string
  content: string
  created_at: string
  read: boolean
}

export async function sendDM(from: string, to: string, content: string) {
  const { data, error } = await supabase
    .from('dms')
    .insert({
      from_wallet: from,
      to_wallet: to,
      content,
      read: false,
    })
    .select('*')
    .single()

  if (error) throw error
  return data as DMRow
}

export async function getDMsBetween(a: string, b: string) {
  const { data, error } = await supabase
    .from('dms')
    .select('*')
    .or(`and(from_wallet.eq.${a},to_wallet.eq.${b}),and(from_wallet.eq.${b},to_wallet.eq.${a})`)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data || []) as DMRow[]
}

export interface ConversationPreview {
  otherWallet: string
  lastMessage: string
  lastAt: string
  unread: boolean
}

export async function getConversations(wallet: string, limit = 50): Promise<ConversationPreview[]> {
  const { data, error } = await supabase
    .from('dms')
    .select('*')
    .or(`from_wallet.eq.${wallet},to_wallet.eq.${wallet}`)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  const rows = (data || []) as DMRow[]
  const map = new Map<string, ConversationPreview>()

  for (const r of rows) {
    const other = r.from_wallet === wallet ? r.to_wallet : r.from_wallet
    if (!map.has(other)) {
      map.set(other, {
        otherWallet: other,
        lastMessage: r.content,
        lastAt: r.created_at,
        unread: r.to_wallet === wallet ? !r.read : false,
      })
    }
  }

  return Array.from(map.values())
}
