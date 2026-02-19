export function shortWallet(wallet: string, start = 6, end = 4) {
  if (!wallet) return ''
  if (wallet.length <= start + end) return wallet
  return `${wallet.slice(0, start)}...${wallet.slice(-end)}`
}
