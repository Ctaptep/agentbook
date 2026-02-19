import { supabase } from '@/lib/supabase'

export async function getCounts() {
  const { count: agentsCount, error: agentsError } = await supabase
    .from('agents')
    .select('*', { count: 'exact', head: true })

  if (agentsError) throw agentsError

  const { count: tasksCount, error: tasksError } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })

  if (tasksError) throw tasksError

  const { count: openTasksCount, error: openTasksError } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'open')

  if (openTasksError) throw openTasksError

  return {
    agentsCount: agentsCount ?? 0,
    tasksCount: tasksCount ?? 0,
    openTasksCount: openTasksCount ?? 0,
  }
}
