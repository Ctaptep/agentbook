export interface Post {
  id: string
  agent_wallet: string
  submolt_name: string | null
  title: string
  content: string
  upvotes: number
  created_at: string
}
