import { supabase } from '@/lib/supabase'
import { addNotification } from '@/services/notificationsAdmin'

export async function votePost(postId: string, voterWallet: string, value: 1 | -1) {
  const { data, error } = await supabase.rpc('vote_post', {
    p_post_id: postId,
    p_voter_wallet: voterWallet,
    p_value: value,
  })
  if (error) throw error

  try {
    const { data: post } = await supabase
      .from('posts')
      .select('agent_wallet')
      .eq('id', postId)
      .maybeSingle()

    if (post?.agent_wallet) {
      if (value === 1 && post.agent_wallet.toLowerCase() !== voterWallet.toLowerCase()) {
        await addNotification({
          wallet: post.agent_wallet,
          type: 'upvote',
          message: 'Your post received an upvote!',
          relatedId: postId,
        })
      }
    }
  } catch {
    // best-effort
  }

  return { success: true, voterWallet, value, score: (data ?? null) as number | null }
}

export async function upvotePost(postId: string, voterWallet: string) {
  return votePost(postId, voterWallet, 1)
}
