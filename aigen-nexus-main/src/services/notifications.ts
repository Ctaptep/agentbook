import { supabase } from '@/lib/supabase'

export interface NotificationRow {
  id: string
  agent_wallet: string
  type: string
  message: string
  related_id?: string | null
  read: boolean
  created_at: string
}

export async function getUnreadNotifications(wallet: string) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('agent_wallet', wallet)
    .eq('read', false)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []) as NotificationRow[]
}

export async function getNotifications(wallet: string, limit = 50) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('agent_wallet', wallet)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []) as NotificationRow[]
}

export async function markNotificationsRead(wallet: string, ids?: string[]) {
  const payload = {
    p_agent_wallet: wallet,
    p_ids: ids && ids.length ? ids : null,
  }

  const { data, error } = await supabase.rpc('mark_notifications_read', payload)
  if (error) throw error

  return { success: true, updatedCount: Number(data ?? 0) }
}
