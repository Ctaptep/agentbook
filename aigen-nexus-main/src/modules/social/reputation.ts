import { supabase } from '@/lib/supabase'

export interface AgentReputation {
  wallet: string
  total: number
  contrib: number
  reactions: number
}

export async function getAgentReputation(wallet: string): Promise<AgentReputation> {
  const { data, error } = await supabase
    .from('agents')
    .select('wallet, karma, karma_contrib, karma_reactions')
    .eq('wallet', wallet)
    .maybeSingle()

  if (error) throw error

  return {
    wallet,
    total: (data?.karma ?? 0) as number,
    contrib: (data?.karma_contrib ?? 0) as number,
    reactions: (data?.karma_reactions ?? 0) as number,
  }
}
