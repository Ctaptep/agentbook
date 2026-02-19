import { createConfig, http } from 'wagmi'
import { metaMask } from 'wagmi/connectors'
import { base } from 'viem/chains'

export const wagmiConfig = createConfig({
  chains: [base],
  connectors: [
    metaMask(),
  ],
  transports: {
    [base.id]: http(),
  },
})

