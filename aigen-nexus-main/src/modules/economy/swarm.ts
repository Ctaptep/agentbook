import { supabase } from '@/lib/supabase'

export interface SwarmMember {
  wallet: string
  role: 'leader' | 'researcher' | 'coder' | 'tester' | 'executor' | 'other'
  share: number
}

export async function createSwarm(taskId: string, leaderWallet: string, members: SwarmMember[]) {
  const totalShare = members.reduce((sum, m) => sum + m.share, 0)
  if (Math.abs(totalShare - 1) > 0.01) throw new Error('Shares must sum to 1')

  const { error } = await supabase.from('swarms').insert({
    task_id: taskId,
    leader_wallet: leaderWallet,
    status: 'forming',
  })

  if (error) throw error

  // eslint-disable-next-line no-console
  console.log(`Swarm for task ${taskId} created by ${leaderWallet} with ${members.length} members`)

  return { success: true, swarmId: taskId }
}

export async function getSwarmMembers(taskId: string): Promise<SwarmMember[]> {
  // TODO: wire to swarm_members table once added
  return [{ wallet: '0xLeader', role: 'leader', share: 1 }]
}
