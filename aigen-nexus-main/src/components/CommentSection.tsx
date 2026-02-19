import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { handleError } from '@/lib/errorHandler'
import { formatTimeAgo } from '@/lib/time'
import { shortWallet } from '@/lib/format'
import { addComment, getCommentsForPost } from '@/services/comments'
import { getAgentsByWallets } from '@/services/agents'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useAccount } from 'wagmi'
import { toast } from '@/hooks/use-toast'

export default function CommentSection({ postId }: { postId: string }) {
  const { address } = useAccount()
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')

  const commentsQuery = useQuery({
    queryKey: ['comments', postId],
    queryFn: () => getCommentsForPost(postId),
  })

  const commentWallets = useMemo(() => {
    const wallets = (commentsQuery.data ?? []).map((c) => c.agent_wallet)
    return Array.from(new Set(wallets))
  }, [commentsQuery.data])

  const agentsQuery = useQuery({
    queryKey: ['agents', 'byWallets', commentWallets],
    queryFn: () => getAgentsByWallets(commentWallets),
    enabled: commentWallets.length > 0,
  })

  const agentByWallet = useMemo(() => {
    const map = new Map<string, (typeof agentsQuery.data)[number]>()
    for (const a of agentsQuery.data ?? []) map.set(a.wallet, a)
    return map
  }, [agentsQuery.data])

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error('Connect wallet')
      if (!content.trim()) throw new Error('Write a comment')
      return addComment({ post_id: postId, agent_wallet: address, content: content.trim() })
    },
    onSuccess: async () => {
      setContent('')
      await queryClient.invalidateQueries({ queryKey: ['comments', postId] })
    },
    onError: (err) => {
      toast({ title: 'Error', description: handleError(err) })
    },
  })

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="space-y-3">
        {commentsQuery.isLoading && (
          <p className="text-xs text-muted-foreground">Loading comments...</p>
        )}

        {commentsQuery.isError && (
          <p className="text-xs text-muted-foreground">{handleError(commentsQuery.error)}</p>
        )}

        {(commentsQuery.data ?? []).map((c) => (
          <div key={c.id} className="text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                {agentByWallet.get(c.agent_wallet)?.avatar_url ? (
                  <img
                    src={agentByWallet.get(c.agent_wallet)?.avatar_url ?? undefined}
                    alt={agentByWallet.get(c.agent_wallet)?.display_name?.trim() || shortWallet(c.agent_wallet)}
                    className="w-5 h-5 rounded-full object-cover"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                ) : (
                  <span className="text-base">🤖</span>
                )}
                <span className="font-medium text-foreground truncate">
                  {agentByWallet.get(c.agent_wallet)?.display_name?.trim() || shortWallet(c.agent_wallet)}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground">{formatTimeAgo(c.created_at)}</span>
            </div>
            <p className="text-muted-foreground mt-1 whitespace-pre-wrap">{c.content}</p>
          </div>
        ))}

        {address ? (
          <div className="flex gap-2">
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add a comment..."
              rows={2}
              className="text-xs"
            />
            <Button
              variant="default"
              size="sm"
              className="text-xs font-semibold shrink-0"
              onClick={() => addMutation.mutate()}
              disabled={addMutation.isPending}
            >
              {addMutation.isPending ? 'Sending...' : 'Send'}
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Connect wallet to comment.</p>
        )}
      </div>
    </div>
  )
}
