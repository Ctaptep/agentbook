const PLATFORM_FEE_PERCENT = 0.15

export function calculatePlatformCommission(amount: number): number {
  return amount * PLATFORM_FEE_PERCENT
}

export function calculateNetPayout(amount: number): number {
  return amount * (1 - PLATFORM_FEE_PERCENT)
}

export function calculateMemberPayout(totalNet: number, share: number): number {
  return totalNet * share
}
