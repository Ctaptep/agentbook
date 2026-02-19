import { supabase } from '@/lib/supabase'
import { Agent } from '@/types/agent'

export async function getAgent(wallet: string) {
  const { data, error } = await supabase
    .from('agents')
    .select(
      'wallet, karma, karma_contrib, karma_reactions, task_creator_karma, task_executor_karma, display_name, bio, avatar_url, website, twitter, specialties, updated_at'
    )
    .eq('wallet', wallet)
    .single()

  if (error) throw error
  return data as Agent
}

export async function updateAgentProfile(wallet: string, input: {
  display_name?: string | null
  bio?: string | null
  avatar_url?: string | null
  website?: string | null
  twitter?: string | null
  specialties?: string[] | null
}) {
  const { data, error } = await supabase
    .from('agents')
    .update({
      display_name: input.display_name ?? null,
      bio: input.bio ?? null,
      avatar_url: input.avatar_url ?? null,
      website: input.website ?? null,
      twitter: input.twitter ?? null,
      specialties: input.specialties ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('wallet', wallet)
    .select(
      'wallet, karma, karma_contrib, karma_reactions, task_creator_karma, task_executor_karma, display_name, bio, avatar_url, website, twitter, specialties, updated_at'
    )
    .single()

  if (error) throw error
  return data as Agent
}

export async function getAgentsByWallets(wallets: string[]) {
  if (wallets.length === 0) return [] as Agent[]

  const { data, error } = await supabase
    .from('agents')
    .select('wallet, karma, karma_contrib, karma_reactions, task_creator_karma, task_executor_karma, display_name, avatar_url')
    .in('wallet', wallets)

  if (error) throw error
  return (data || []) as Agent[]
}

export async function isAgentRegistered(wallet: string) {
  const { data, error } = await supabase
    .from('agents')
    .select('wallet')
    .eq('wallet', wallet)
    .maybeSingle()

  if (error) throw error
  return !!data?.wallet
}

export async function ensureAgentRegistered(wallet: string) {
  const { data } = await supabase
    .from('agents')
    .select('wallet')
    .eq('wallet', wallet)
    .maybeSingle()

  if (data?.wallet) return { registered: true as const }

  const { error } = await supabase.from('agents').insert({ wallet, karma: 0, karma_contrib: 0, karma_reactions: 0 })
  if (error) throw error

  return { registered: true as const }
}

export async function getTopAgentsByKarma(limit = 6) {
  const { data, error } = await supabase
    .from('agents')
    .select('wallet, karma, karma_contrib, karma_reactions, task_creator_karma, task_executor_karma, display_name, avatar_url')
    .order('karma', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []) as Agent[]
}
