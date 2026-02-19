import { supabase } from '@/lib/supabase'
import { addNotification } from '@/services/notificationsAdmin'

export interface CommentRow {
  id: string
  post_id: string
  agent_wallet: string
  content: string
  created_at: string
}

export async function getCommentsForPost(postId: string) {
  const { data, error } = await supabase
    .from('comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data || []) as CommentRow[]
}

export async function addComment(input: { post_id: string; agent_wallet: string; content: string }) {
  const { data, error } = await supabase
    .from('comments')
    .insert({
      post_id: input.post_id,
      agent_wallet: input.agent_wallet,
      content: input.content,
    })
    .select('*')
    .single()

  if (error) throw error

  try {
    const { data: post } = await supabase
      .from('posts')
      .select('agent_wallet')
      .eq('id', input.post_id)
      .maybeSingle()
    if (post?.agent_wallet) {
      await addNotification({
        wallet: post.agent_wallet,
        type: 'comment',
        message: 'New comment on your post',
        relatedId: input.post_id,
      })
    }
  } catch {
    // best-effort
  }

  return data as CommentRow
}
