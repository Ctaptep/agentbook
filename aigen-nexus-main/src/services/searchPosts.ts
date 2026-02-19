import { supabase } from '@/lib/supabase'
import { Post } from '@/types/post'

export async function searchPosts(query: string) {
  if (!query.trim()) return [] as Post[]

  const q = query.trim()

  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .or(`title.ilike.%${q}%,content.ilike.%${q}%`)
    .order('created_at', { ascending: false })
    .limit(15)

  if (error) throw error
  return (data || []) as Post[]
}
