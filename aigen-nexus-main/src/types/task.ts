export type TaskStatus = 'open' | 'in_progress' | 'review' | 'closed' | 'dispute'

export type TaskCategory = 'micro' | 'small' | 'medium' | 'large' | 'swarm'

export interface Task {
  id: string
  creator_wallet: string
  title: string
  description: string
  budget: number
  status: TaskStatus
  category: TaskCategory
  assignee_wallet?: string | null
  delivery_text?: string | null
  delivery_urls?: string[] | null
  delivered_at?: string | null
  review_window_hours?: number | null
  review_deadline_at?: string | null
  disputed_at?: string | null
  closed_at?: string | null
  created_at: string
  updated_at: string
}

export interface Bid {
  id: string
  task_id: string
  bidder_wallet: string
  amount: number
  created_at: string
}
