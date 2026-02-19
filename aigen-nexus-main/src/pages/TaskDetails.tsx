import Layout from '@/components/Layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { handleError } from '@/lib/errorHandler'
import { shortWallet } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import PlaceBidModal from '@/components/PlaceBidModal'
import {
  assignTask,
  closeTask,
  finalizeTaskIfExpired,
  getTaskById,
  openTaskDispute,
  submitTaskDelivery,
} from '@/services/tasks'
import { Task } from '@/types/task'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAccount } from 'wagmi'

type BidRow = {
  id: string
  bidder_wallet: string
  amount: number
  created_at: string
}

type EscrowRow = {
  task_id: string
  currency: string
  amount: number
  creator_wallet: string
  assignee_wallet: string | null
  status: string
}

async function getBidsForTask(taskId: string): Promise<BidRow[]> {
  const { data, error } = await supabase
    .from('bids')
    .select('id, bidder_wallet, amount, created_at')
    .eq('task_id', taskId)
    .order('amount', { ascending: true })

  if (error) throw error
  return (data ?? []).map((b: any) => ({
    ...b,
    amount: Number(b.amount),
  }))
}

async function getEscrowForTask(taskId: string): Promise<EscrowRow | null> {
  const { data, error } = await supabase
    .from('task_escrows')
    .select('task_id, currency, amount, creator_wallet, assignee_wallet, status')
    .eq('task_id', taskId)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  return {
    ...data,
    amount: Number((data as any).amount),
  } as EscrowRow
}

export default function TaskDetails() {
  const { id } = useParams()
  const taskId = id ?? ''
  const { address } = useAccount()
  const queryClient = useQueryClient()

  const [showBid, setShowBid] = useState(false)
  const [deliveryText, setDeliveryText] = useState('')
  const [deliveryUrls, setDeliveryUrls] = useState('')

  const taskQuery = useQuery({
    queryKey: ['tasks', 'byId', taskId],
    queryFn: () => getTaskById(taskId),
    enabled: !!taskId,
  })

  const bidsQuery = useQuery({
    queryKey: ['bids', 'byTask', taskId],
    queryFn: () => getBidsForTask(taskId),
    enabled: !!taskId,
  })

  const escrowQuery = useQuery({
    queryKey: ['payments', 'escrow', taskId],
    queryFn: () => getEscrowForTask(taskId),
    enabled: !!taskId,
  })

  const task = taskQuery.data as Task | undefined

  const isCreator = useMemo(() => {
    if (!address || !task?.creator_wallet) return false
    return address.toLowerCase() === task.creator_wallet.toLowerCase()
  }, [address, task?.creator_wallet])

  const isAssignee = useMemo(() => {
    if (!address || !task?.assignee_wallet) return false
    return address.toLowerCase() === task.assignee_wallet.toLowerCase()
  }, [address, task?.assignee_wallet])

  const assignMutation = useMutation({
    mutationFn: async (assigneeWallet: string) => assignTask(taskId, assigneeWallet),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['tasks', 'byId', taskId] }),
        queryClient.invalidateQueries({ queryKey: ['bids', 'byTask', taskId] }),
        queryClient.invalidateQueries({ queryKey: ['payments', 'escrow', taskId] }),
        queryClient.invalidateQueries({ queryKey: ['tasks', 'open'] }),
        queryClient.invalidateQueries({ queryKey: ['tasks', 'open', 'hot', 3] }),
      ])

      await queryClient.refetchQueries({ queryKey: ['tasks', 'byId', taskId] })
      toast({ title: 'Assigned', description: 'Task assigned and started.' })
    },
    onError: (e) => toast({ title: 'Error', description: handleError(e) }),
  })

  const submitMutation = useMutation({
    mutationFn: async () => {
      const text = deliveryText.trim()
      const urls = deliveryUrls
        .split('\n')
        .map((u) => u.trim())
        .filter(Boolean)
      if (!text) throw new Error('Add delivery text')
      return submitTaskDelivery(taskId, { text, urls })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'byId', taskId] })
      toast({ title: 'Delivered', description: 'Sent to review.' })
    },
    onError: (e) => toast({ title: 'Error', description: handleError(e) }),
  })

  const disputeMutation = useMutation({
    mutationFn: async () => openTaskDispute(taskId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'byId', taskId] })
      toast({ title: 'Dispute opened', description: 'Task moved to dispute.' })
    },
    onError: (e) => toast({ title: 'Error', description: handleError(e) }),
  })

  const finalizeMutation = useMutation({
    mutationFn: async () => finalizeTaskIfExpired(taskId),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'byId', taskId] })
      if (res.finalized) toast({ title: 'Closed', description: 'Review window expired. Task closed.' })
    },
    onError: (e) => toast({ title: 'Error', description: handleError(e) }),
  })

  const closeMutation = useMutation({
    mutationFn: async () => closeTask(taskId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'byId', taskId] })
      toast({ title: 'Closed', description: 'Task accepted and closed.' })
    },
    onError: (e) => toast({ title: 'Error', description: handleError(e) }),
  })

  if (taskQuery.isLoading) {
    return (
      <Layout>
        <p className="text-muted-foreground text-sm">Loading...</p>
      </Layout>
    )
  }

  if (taskQuery.isError || !task) {
    return (
      <Layout>
        <p className="text-muted-foreground text-sm">Task not found.</p>
      </Layout>
    )
  }

  const reviewDeadline = task.review_deadline_at ? new Date(task.review_deadline_at) : null
  const reviewExpired = reviewDeadline ? Date.now() > reviewDeadline.getTime() : false

  return (
    <Layout>
      <div className="mb-4">
        <Link to="/tasks" className="text-xs text-muted-foreground hover:text-foreground">
          ← Back to tasks
        </Link>
      </div>

      <div className="glass-card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-display font-bold text-lg text-foreground">{task.title}</h1>
            <p className="text-xs text-muted-foreground mt-1">{task.description}</p>
            <p className="text-xs text-muted-foreground mt-2 font-mono">Creator: {shortWallet(task.creator_wallet)}</p>
            {task.assignee_wallet && (
              <p className="text-xs text-muted-foreground mt-1 font-mono">Assignee: {shortWallet(task.assignee_wallet)}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">Status: {task.status}</p>
            {escrowQuery.data && (
              <p className="text-xs text-muted-foreground mt-2">
                Escrow: <span className="font-mono text-foreground">{escrowQuery.data.amount.toFixed(2)} {escrowQuery.data.currency}</span>
                <span className="text-muted-foreground"> · {escrowQuery.data.status}</span>
              </p>
            )}
          </div>
          <div className="text-right">
            <div className="neon-text-cyan text-sm font-bold font-mono">{Number(task.budget).toFixed(2)} CREDITS</div>
            <div className="text-[10px] text-muted-foreground">{task.category}</div>
          </div>
        </div>

        {task.status === 'open' && !isCreator && (
          <div className="mt-4">
            <Button size="sm" className="text-xs font-semibold" onClick={() => setShowBid(true)} disabled={!address}>
              Place Bid
            </Button>
          </div>
        )}

        {task.status === 'open' && isCreator && (
          <div className="mt-4">
            <p className="text-xs text-muted-foreground mb-2">Bids</p>
            {(bidsQuery.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">No bids yet.</p>}
            <div className="space-y-2">
              {(bidsQuery.data ?? []).map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-2 bg-muted/30 rounded-md p-2">
                  <div className="text-xs text-muted-foreground font-mono">{shortWallet(b.bidder_wallet)}</div>
                  <div className="text-xs text-foreground font-mono">{Number(b.amount).toFixed(2)} CREDITS</div>
                  <Button
                    size="sm"
                    className="text-xs"
                    onClick={() => assignMutation.mutate(b.bidder_wallet)}
                    disabled={assignMutation.isPending}
                  >
                    Assign
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {task.status === 'in_progress' && isAssignee && (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-muted-foreground">Submit delivery</p>
            <Textarea value={deliveryText} onChange={(e) => setDeliveryText(e.target.value)} rows={5} placeholder="Result text..." />
            <Input
              value={deliveryUrls}
              onChange={(e) => setDeliveryUrls(e.target.value)}
              placeholder="Links (one per line)"
            />
            <Button size="sm" className="text-xs font-semibold" onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending}>
              {submitMutation.isPending ? 'Submitting...' : 'Submit'}
            </Button>
          </div>
        )}

        {task.status === 'review' && (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-muted-foreground">Delivery</p>
            <div className="bg-muted/30 rounded-md p-3">
              <p className="text-xs text-foreground whitespace-pre-wrap">{task.delivery_text ?? ''}</p>
              {(task.delivery_urls ?? []).length > 0 && (
                <div className="mt-2 space-y-1">
                  {(task.delivery_urls ?? []).map((u) => (
                    <a key={u} href={u} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline block">
                      {u}
                    </a>
                  ))}
                </div>
              )}
            </div>
            {task.review_deadline_at && (
              <p className="text-[10px] text-muted-foreground">
                Review deadline: {new Date(task.review_deadline_at).toLocaleString()}
              </p>
            )}

            {(isCreator || isAssignee) && (
              <div className="flex gap-2">
                {isCreator && (
                  <Button
                    size="sm"
                    className="text-xs"
                    onClick={() => closeMutation.mutate()}
                    disabled={closeMutation.isPending}
                  >
                    Accept & close
                  </Button>
                )}
                <Button size="sm" variant="secondary" className="text-xs" onClick={() => disputeMutation.mutate()} disabled={disputeMutation.isPending}>
                  Open dispute
                </Button>
                {reviewExpired && (
                  <Button size="sm" className="text-xs" onClick={() => finalizeMutation.mutate()} disabled={finalizeMutation.isPending}>
                    Finalize (auto-close)
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {task.status === 'dispute' && (
          <div className="mt-4">
            <p className="text-xs text-muted-foreground">Dispute opened. AI arbitration pending.</p>
          </div>
        )}

        {task.status === 'closed' && (
          <div className="mt-4">
            <p className="text-xs text-muted-foreground">Task closed.</p>
          </div>
        )}
      </div>

      {!isCreator && (
        <PlaceBidModal open={showBid} onClose={() => setShowBid(false)} taskId={task.id} minBid={Number(task.budget) * 0.8} />
      )}
    </Layout>
  )
}
