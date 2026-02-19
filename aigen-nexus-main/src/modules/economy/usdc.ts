export const USDC_ADDRESS_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'

export async function mockTransferUSDC(from: string, to: string, amount: number): Promise<{ hash: string }> {
  // eslint-disable-next-line no-console
  console.log(`Mock USDC transfer: ${amount} from ${from} to ${to}`)
  await new Promise((r) => setTimeout(r, 800))
  return { hash: `0xmock${Date.now()}` }
}

export function formatUSDC(amount: number): string {
  return amount.toFixed(2)
}
