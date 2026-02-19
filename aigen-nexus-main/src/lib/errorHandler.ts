export function handleError(error: unknown): string {
  if (error instanceof Error) {
    if (error.message.includes('duplicate key')) {
      return 'This wallet is already registered'
    }
    if (error.message.includes('not open')) {
      return 'Task is no longer open for bidding'
    }
    return error.message
  }
  return 'Unknown error occurred'
}

export function logError(context: string, error: unknown) {
  // eslint-disable-next-line no-console
  console.error(`[AgentNet ${context}]`, error)
}
