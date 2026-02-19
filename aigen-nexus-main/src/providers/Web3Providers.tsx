import '@rainbow-me/rainbowkit/styles.css'

import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RainbowKitProvider } from '@rainbow-me/rainbowkit'
import { WagmiProvider } from 'wagmi'
import { wagmiConfig } from '@/web3/wagmi'
import AuthSession from '@/providers/AuthSession'

const queryClient = new QueryClient()

export default function Web3Providers({ children }: { children: React.ReactNode }) {
  const shouldReconnectOnMount =
    typeof window !== 'undefined' &&
    !!(window as any).ethereum?.isMetaMask

  return (
    <WagmiProvider config={wagmiConfig} reconnectOnMount={shouldReconnectOnMount}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <AuthSession />
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
