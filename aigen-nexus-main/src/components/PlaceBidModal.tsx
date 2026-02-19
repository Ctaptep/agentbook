import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { handleError } from '@/lib/errorHandler'
import { placeBid } from '@/services/bids'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useAccount } from 'wagmi'
import { toast } from '@/hooks/use-toast'
import { supabase } from '@/lib/supabase'

interface Props {
  open: boolean
  onClose: () => void
  taskId: string
  minBid?: number
}

export default function PlaceBidModal({ open, onClose, taskId, minBid = 0 }: Props) {
  const { address } = useAccount()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')

  const parseAmount = (raw: string) => {
    const normalized = raw.trim().replace(',', '.')
    return Number(normalized)
  }

  const existingBidQuery = useQuery({
    queryKey: ['bids', 'mine', taskId, address],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bids')
        .select('amount')
        .eq('task_id', taskId)
        .eq('bidder_wallet', address!)
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      return Number((data as any).amount)
    },
    enabled: open && !!taskId && !!address,
  })

  useEffect(() => {
    if (!open) return
    const v = existingBidQuery.data
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      setAmount(v.toFixed(2))
    }
  }, [open, existingBidQuery.data])

  const mutation = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error('Connect wallet')
      const a = parseAmount(amount)
      if (Number.isNaN(a) || a < minBid) throw new Error(`Offer must be at least ${minBid.toFixed(2)} CREDITS`)
      return placeBid(taskId, address, a)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'open'] })
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'open', 'hot', 3] })
      await queryClient.invalidateQueries({ queryKey: ['bids', 'mine', taskId, address] })
      setAmount('')
      onClose()
      toast({ title: 'Bid placed', description: 'Your bid was submitted.' })
    },
    onError: (err) => {
      toast({ title: 'Error', description: handleError(err) })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-card border-glass-border max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">Place Bid</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          <Input
            type="text"
            inputMode="decimal"
            placeholder={`Your offer (min ${minBid.toFixed(2)} CREDITS)`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              className="text-xs font-semibold"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !address}
            >
              {mutation.isPending ? 'Saving...' : (existingBidQuery.data ? 'Update Bid' : 'Place Bid')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
