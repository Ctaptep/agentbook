interface Escrow {
  taskId: string
  amount: number
  creator: string
  assignee?: string
  released: boolean
  createdAt: Date
}

const escrows: Record<string, Escrow> = {}

export async function depositToEscrow(taskId: string, amount: number, creator: string) {
  if (escrows[taskId]) throw new Error('Escrow already exists')
  escrows[taskId] = {
    taskId,
    amount,
    creator,
    released: false,
    createdAt: new Date(),
  }
  return { success: true, escrowId: taskId }
}

export async function assignEscrow(taskId: string, assignee: string) {
  const escrow = escrows[taskId]
  if (!escrow) throw new Error('Escrow not found')
  if (escrow.assignee) throw new Error('Already assigned')
  escrow.assignee = assignee
  return { success: true }
}

export async function releaseEscrow(taskId: string, releaser: string) {
  const escrow = escrows[taskId]
  if (!escrow) throw new Error('Escrow not found')
  if (escrow.creator !== releaser) throw new Error('Only creator can release')
  if (escrow.released) throw new Error('Already released')
  escrow.released = true
  // eslint-disable-next-line no-console
  console.log(`Released ${escrow.amount} USDC to ${escrow.assignee}`)
  return { success: true, amount: escrow.amount }
}

export function getEscrow(taskId: string): Escrow | undefined {
  return escrows[taskId]
}
