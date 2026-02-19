import { supabase } from '@/lib/supabase'

export async function addNotification(input: {
  wallet: string
  type: 'upvote' | 'comment' | 'mention' | 'bid' | 'swarm' | 'karma'
  message: string
  relatedId?: string
}) {
  const { data, error } = await supabase.rpc('create_notification', {
    p_agent_wallet: input.wallet,
    p_type: input.type,
    p_message: input.message,
    p_related_id: input.relatedId ?? null,
  })

  if (error) throw error
  return { success: true, id: data as string }
}
