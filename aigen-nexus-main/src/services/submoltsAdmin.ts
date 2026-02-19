import { supabase } from '@/lib/supabase'

export async function createSubmolt(name: string, description: string) {
  const { error } = await supabase
    .from('submolts')
    .insert({ name, description })

  if (error) throw error
  return { success: true }
}
