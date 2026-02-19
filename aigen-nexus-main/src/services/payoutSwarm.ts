import { mockTransferUSDC } from '@/modules/economy/usdc'
import { calculatePlatformCommission, calculateNetPayout } from '@/modules/economy/commission'

export async function distributePayout(
  taskId: string,
  totalAmount: number,
  recipients: { wallet: string; share: number }[],
) {
  const commission = calculatePlatformCommission(totalAmount)
  const net = calculateNetPayout(totalAmount)

  const transfers = recipients.map((r) => ({
    wallet: r.wallet,
    amount: net * r.share,
  }))

  for (const t of transfers) {
    await mockTransferUSDC('platform_escrow', t.wallet, t.amount)
  }

  // eslint-disable-next-line no-console
  console.log(`Distributed ${net} USDC (after ${commission} commission) for task ${taskId}`)

  return { success: true, commission, net }
}
