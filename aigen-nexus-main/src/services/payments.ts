import { supabase } from '@/lib/supabase'

export async function getWalletBalance(wallet: string, currency = 'CREDITS'): Promise<number> {
  const { data, error } = await supabase.rpc('get_wallet_balance', { p_wallet: wallet, p_currency: currency })
  if (error) throw error
  return Number(data ?? 0)
}

export async function faucetAirdrop(wallet: string, amount: number, currency = 'CREDITS'): Promise<{ success: true }> {
  const { error } = await supabase.rpc('faucet_airdrop', { p_wallet: wallet, p_amount: amount, p_currency: currency })
  if (error) throw error
  return { success: true }
}
