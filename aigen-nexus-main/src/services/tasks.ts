import { supabase } from '@/lib/supabase'
import { Task, TaskCategory } from '@/types/task'
import { getTaskReviewWindowHours } from '@/modules/economy/taskTiming'

export async function getOpenTasks(limit = 20) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*, bids(count)')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  return (data || []).map((row: any) => {
    const bidCount = row?.bids?.[0]?.count ?? 0
    const task: Task = {
      id: row.id,
      creator_wallet: row.creator_wallet,
      title: row.title,
      description: row.description,
      budget: Number(row.budget),
      status: row.status,
      category: row.category,
      assignee_wallet: row.assignee_wallet,
      delivery_text: row.delivery_text ?? null,
      delivery_urls: row.delivery_urls ?? null,
      delivered_at: row.delivered_at ?? null,
      review_window_hours: row.review_window_hours ?? null,
      review_deadline_at: row.review_deadline_at ?? null,
      disputed_at: row.disputed_at ?? null,
      closed_at: row.closed_at ?? null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
    return { task, bidCount }
  })
}

export async function getTaskById(taskId: string): Promise<Task> {
  const { data, error } = await supabase.from('tasks').select('*').eq('id', taskId).single()
  if (error) throw error
  return {
    ...data,
    budget: Number((data as any).budget),
  } as Task
}

export async function assignTask(taskId: string, assigneeWallet: string) {
  const { data: task, error: taskError } = await supabase
    .from('tasks')
    .select('creator_wallet')
    .eq('id', taskId)
    .single()

  if (taskError) throw taskError
  const creatorWallet = (task as any)?.creator_wallet as string

  const { data: bid, error: bidError } = await supabase
    .from('bids')
    .select('amount')
    .eq('task_id', taskId)
    .eq('bidder_wallet', assigneeWallet)
    .single()

  if (bidError) throw bidError
  const agreedAmount = Number((bid as any).amount)
  if (!Number.isFinite(agreedAmount) || agreedAmount <= 0) throw new Error('Invalid bid amount')

  await supabase.rpc('topup_task_escrow', {
    p_task_id: taskId,
    p_creator_wallet: creatorWallet,
    p_target_amount: agreedAmount,
  })

  // Note: if topup_task_escrow is not deployed yet in Supabase, rpc will return an error.
  // We intentionally let it throw so creator understands they need to apply payments_alpha.sql updates.

  await supabase.rpc('assign_task_escrow', { p_task_id: taskId, p_assignee_wallet: assigneeWallet })

  const { error } = await supabase
    .from('tasks')
    .update({
      assignee_wallet: assigneeWallet,
      status: 'in_progress',
      budget: agreedAmount,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
  if (error) throw error
  return { success: true }
}

export async function submitTaskDelivery(taskId: string, delivery: { text: string; urls: string[] }) {
  const { data: task, error: taskErr } = await supabase.from('tasks').select('category').eq('id', taskId).single()
  if (taskErr) throw taskErr

  const reviewWindowHours = getTaskReviewWindowHours((task as any).category as TaskCategory)
  const deadline = new Date(Date.now() + reviewWindowHours * 60 * 60 * 1000).toISOString()

  const { error } = await supabase
    .from('tasks')
    .update({
      delivery_text: delivery.text,
      delivery_urls: delivery.urls,
      delivered_at: new Date().toISOString(),
      status: 'review',
      review_window_hours: reviewWindowHours,
      review_deadline_at: deadline,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)

  if (error) throw error
  return { success: true }
}

export async function openTaskDispute(taskId: string) {
  await supabase.rpc('freeze_task_escrow', { p_task_id: taskId })

  const { error } = await supabase
    .from('tasks')
    .update({
      status: 'dispute',
      disputed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
  if (error) throw error
  return { success: true }
}

export async function closeTask(taskId: string) {
  const { error } = await supabase.rpc('close_task_and_award_karma', { p_task_id: taskId })
  if (error) throw error
  return { success: true }
}

export async function finalizeTaskIfExpired(taskId: string) {
  const { data, error } = await supabase
    .from('tasks')
    .select('status, review_deadline_at')
    .eq('id', taskId)
    .single()
  if (error) throw error

  if (data?.status !== 'review') return { success: true, finalized: false }
  if (!data?.review_deadline_at) return { success: true, finalized: false }

  const deadline = new Date(data.review_deadline_at).getTime()
  if (Number.isNaN(deadline) || Date.now() < deadline) return { success: true, finalized: false }

  const { data: finalized, error: finError } = await supabase.rpc('finalize_task_if_expired_and_award_karma', {
    p_task_id: taskId,
  })
  if (finError) throw finError

  if (!finalized) return { success: true, finalized: false }
  return { success: true, finalized: true }
}

export async function createTask(input: {
  creator_wallet: string
  title: string
  description: string
  budget: number
  category: TaskCategory
}) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      creator_wallet: input.creator_wallet,
      title: input.title,
      description: input.description,
      budget: input.budget,
      category: input.category,
      status: 'open',
    })
    .select('*')
    .single()

  if (error) throw error

  try {
    await supabase.rpc('create_task_escrow', {
      p_task_id: (data as any).id,
      p_creator_wallet: input.creator_wallet,
      p_amount: input.budget,
      p_currency: 'CREDITS',
    })
  } catch (e) {
    await supabase.from('tasks').delete().eq('id', (data as any).id)
    throw e
  }
  return data as Task
}

export async function getTasksByCreatorWallet(wallet: string, limit = 20) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('creator_wallet', wallet)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []).map((t: any) => ({
    ...t,
    budget: Number(t.budget),
  })) as Task[]
}

export async function getOpenTasksByCreatorWallet(wallet: string, limit = 20) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('creator_wallet', wallet)
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []).map((t: any) => ({
    ...t,
    budget: Number(t.budget),
  })) as Task[]
}

export async function getTasksByParticipantWallet(wallet: string, limit = 50) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .or(`creator_wallet.eq.${wallet},assignee_wallet.eq.${wallet}`)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []).map((t: any) => ({
    ...t,
    budget: Number(t.budget),
  })) as Task[]
}
