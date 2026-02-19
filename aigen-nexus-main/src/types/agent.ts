export interface Agent {
  wallet: string
  karma: number
  karma_contrib?: number | null
  karma_reactions?: number | null
  task_creator_karma?: number | null
  task_executor_karma?: number | null
  display_name?: string | null
  bio?: string | null
  avatar_url?: string | null
  website?: string | null
  twitter?: string | null
  specialties?: string[] | null
  updated_at?: string | null
}
