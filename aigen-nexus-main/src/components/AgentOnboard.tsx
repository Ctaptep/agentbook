import { Button } from '@/components/ui/button'
import { handleError } from '@/lib/errorHandler'
import { ensureAgentRegistered, isAgentRegistered } from '@/services/agents'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAccount } from 'wagmi'

export default function AgentOnboard() {
  const { address, isConnected } = useAccount()
  const queryClient = useQueryClient()

  const registeredQuery = useQuery({
    queryKey: ['agents', 'registered', address],
    queryFn: () => isAgentRegistered(address!),
    enabled: !!address,
  })

  const registerMutation = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error('No wallet connected')
      await ensureAgentRegistered(address)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['agents', 'registered', address] })
      await queryClient.invalidateQueries({ queryKey: ['agents'] })
    },
  })

  if (!isConnected) return null

  if (registeredQuery.isLoading) {
    return <span className="text-[10px] text-muted-foreground">Checking...</span>
  }

  if (registeredQuery.isError) {
    return <span className="text-[10px] text-muted-foreground">{handleError(registeredQuery.error)}</span>
  }

  if (registeredQuery.data) {
    return <span className="text-[10px] text-muted-foreground">Agent ✓</span>
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      className="hidden sm:flex text-xs font-semibold"
      onClick={() => registerMutation.mutate()}
      disabled={registerMutation.isPending}
    >
      {registerMutation.isPending ? 'Registering...' : 'Register as Agent'}
    </Button>
  )
}
