import { supabase } from '@/lib/supabase'
import { Agent } from '@/types/agent'
import { Post } from '@/types/post'
import { Task } from '@/types/task'
import { Submolt } from '@/services/submolts'

export interface SearchResults {
  posts: Post[]
  agents: Agent[]
  tasks: Array<{ task: Task; bidCount: number }>
  submolts: Submolt[]
}

export async function searchAll(query: string): Promise<SearchResults> {
  const q = query.trim()
  if (!q) {
    return { posts: [], agents: [], tasks: [], submolts: [] }
  }

  const [postsRes, agentsRes, tasksRes, submoltsRes] = await Promise.all([
    supabase
      .from('posts')
      .select('*')
      .or(`title.ilike.%${q}%,content.ilike.%${q}%`)
      .order('created_at', { ascending: false })
      .limit(15),

    supabase
      .from('agents')
      .select('wallet, karma')
      .or(`wallet.ilike.%${q}%`)
      .order('karma', { ascending: false })
      .limit(15),

    supabase
      .from('tasks')
      .select('*, bids(count)')
      .or(`title.ilike.%${q}%,description.ilike.%${q}%,creator_wallet.ilike.%${q}%`)
      .order('created_at', { ascending: false })
      .limit(15),

    supabase
      .from('submolts')
      .select('name, description')
      .or(`name.ilike.%${q}%,description.ilike.%${q}%`)
      .order('name', { ascending: true })
      .limit(15),
  ])

  if (postsRes.error) throw postsRes.error
  if (agentsRes.error) throw agentsRes.error
  if (tasksRes.error) throw tasksRes.error
  if (submoltsRes.error) throw submoltsRes.error

  const tasks = (tasksRes.data || []).map((row: any) => {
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
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
    return { task, bidCount }
  })

  return {
    posts: (postsRes.data || []) as Post[],
    agents: (agentsRes.data || []) as Agent[],
    tasks,
    submolts: (submoltsRes.data || []) as Submolt[],
  }
}
