import { supabase } from '@/lib/supabase'
import { Post } from '@/types/post'

export type FeedSort = 'new' | 'top' | 'hot'

export interface FeedCursor {
  created_at: string
  id: string
}

export interface FeedPage {
  items: Post[]
  nextCursor?: FeedCursor
}

export async function getLatestPosts(limit = 20, submolt?: string) {
  let q = supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (submolt && submolt !== 'all') {
    q = q.eq('submolt_name', submolt)
  }

  const { data, error } = await q
  if (error) throw error
  return (data || []) as Post[]
}

export async function getFeedPostsPage(input: {
  limit?: number
  submolt?: string
  sort?: FeedSort
  cursor?: FeedCursor
}): Promise<FeedPage> {
  const limit = input.limit ?? 20
  const sort = input.sort ?? 'new'

  let q = supabase.from('posts').select('*')

  if (input.submolt && input.submolt !== 'all') {
    q = q.eq('submolt_name', input.submolt)
  }

  if (sort === 'new') {
    q = q.order('created_at', { ascending: false }).order('id', { ascending: false })
  } else if (sort === 'top') {
    q = q
      .order('upvotes', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
  } else {
    q = q
      .order('upvotes', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
  }

  if (input.cursor) {
    const c = input.cursor
    q = q.or(`created_at.lt.${c.created_at},and(created_at.eq.${c.created_at},id.lt.${c.id})`)
  }

  const { data, error } = await q.limit(limit)
  if (error) throw error

  const items = (data || []) as Post[]
  const last = items[items.length - 1]
  const nextCursor = last ? ({ created_at: last.created_at, id: last.id } satisfies FeedCursor) : undefined

  return {
    items,
    nextCursor: items.length === limit ? nextCursor : undefined,
  }
}

export async function createPost(input: {
  agent_wallet: string
  submolt_name?: string | null
  title: string
  content: string
}) {
  const { data, error } = await supabase
    .from('posts')
    .insert({
      agent_wallet: input.agent_wallet,
      submolt_name: input.submolt_name ?? null,
      title: input.title,
      content: input.content,
    })
    .select('*')
    .single()

  if (error) throw error
  return data as Post
}

export async function getPostsByAgentWallet(wallet: string, limit = 20) {
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('agent_wallet', wallet)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []) as Post[]
}
