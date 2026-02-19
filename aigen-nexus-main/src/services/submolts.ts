import { supabase } from '@/lib/supabase'

export interface Submolt {
  name: string
  description: string | null
}

export async function getAllSubmolts() {
  const { data, error } = await supabase
    .from('submolts')
    .select('name, description')
    .order('name', { ascending: true })

  if (error) throw error
  return (data || []) as Submolt[]
}
