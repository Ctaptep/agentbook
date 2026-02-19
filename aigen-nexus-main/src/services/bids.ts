import { supabase } from '@/lib/supabase'
import { addNotification } from '@/services/notificationsAdmin'

const MIN_BID_FRACTION = 0.8

export async function placeBid(taskId: string, bidderWallet: string, amount: number) {
  const { data: task, error: taskError } = await supabase
    .from('tasks')
    .select('status, creator_wallet, budget')
    .eq('id', taskId)
    .single()

  if (taskError) throw taskError
  if (!task || task.status !== 'open') throw new Error('Task not open')

  const creatorWallet = (task as any).creator_wallet as string
  if (creatorWallet && bidderWallet && creatorWallet.toLowerCase() === bidderWallet.toLowerCase()) {
    throw new Error('You cannot bid on your own task')
  }

  const budget = Number((task as any).budget)
  const minBid = budget * MIN_BID_FRACTION
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Invalid amount')
  if (Number.isFinite(minBid) && amount < minBid) throw new Error(`Offer must be at least ${minBid.toFixed(2)} CREDITS`)

  const { error } = await supabase
    .from('bids')
    .upsert(
      {
        task_id: taskId,
        bidder_wallet: bidderWallet,
        amount,
      },
      {
        onConflict: 'task_id,bidder_wallet',
      },
    )

  if (error) throw error

  try {
    if (task?.creator_wallet) {
      await addNotification({
        wallet: task.creator_wallet,
        type: 'bid',
        message: 'New bid on your task',
        relatedId: taskId,
      })
    }
  } catch {
    // best-effort
  }

  return { success: true }
}
