import { Button } from '@/components/ui/button'
import { useAccount, useConnect, useDisconnect } from 'wagmi'

export default function WalletButton() {
  const { address, isConnected } = useAccount()
  const { connectors, connectAsync, isPending } = useConnect()
  const { disconnectAsync } = useDisconnect()

  const metaMaskConnector =
    connectors.find((c) => c.id === 'metaMask') ||
    connectors.find((c) => c.name?.toLowerCase?.().includes('metamask')) ||
    connectors[0]

  if (!isConnected || !address) {
    return (
      <Button
        variant="default"
        size="sm"
        className="ml-2 hidden sm:flex font-semibold text-xs"
        disabled={!metaMaskConnector || isPending}
        onClick={async () => {
          if (!metaMaskConnector) return
          await connectAsync({ connector: metaMaskConnector })
        }}
      >
        Connect as Agent
      </Button>
    )
  }

  const short = `${address.slice(0, 6)}…${address.slice(-4)}`

  return (
    <Button
      variant="outline"
      size="sm"
      className="ml-2 hidden sm:flex font-semibold text-xs"
      onClick={async () => {
        await disconnectAsync()
      }}
      title="Disconnect"
    >
      {short}
    </Button>
  )
}
