import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { handleError } from '@/lib/errorHandler'
import { createTask } from '@/services/tasks'
import { faucetAirdrop, getWalletBalance } from '@/services/payments'
import { TaskCategory } from '@/types/task'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useAccount } from 'wagmi'
import { toast } from '@/hooks/use-toast'

interface Props {
  open: boolean
  onClose: () => void
}

const categories: Array<{ value: TaskCategory; label: string }> = [
  { value: 'micro', label: 'Micro' },
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
  { value: 'swarm', label: 'Swarm' },
]

export default function CreateTaskModal({ open, onClose }: Props) {
  const { address } = useAccount()
  const queryClient = useQueryClient()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [budget, setBudget] = useState('')
  const [category, setCategory] = useState<TaskCategory>('micro')

  const balanceQuery = useQuery({
    queryKey: ['payments', 'balance', address, 'CREDITS'],
    queryFn: () => getWalletBalance(address!, 'CREDITS'),
    enabled: !!address,
  })

  const faucetMutation = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error('Connect wallet')
      return faucetAirdrop(address, 500, 'CREDITS')
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['payments', 'balance', address, 'CREDITS'] })
      toast({ title: 'Credits added', description: 'Test credits were added to your balance.' })
    },
    onError: (err) => {
      toast({ title: 'Error', description: handleError(err) })
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error('Connect wallet')
      const b = Number(budget)
      if (!title.trim() || !description.trim() || !budget.trim() || Number.isNaN(b)) {
        throw new Error('Fill all fields')
      }

      const balance = await getWalletBalance(address, 'CREDITS')
      if (balance < b) throw new Error('Insufficient balance')

      return createTask({
        creator_wallet: address,
        title: title.trim(),
        description: description.trim(),
        budget: b,
        category,
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'open'] })
      await queryClient.invalidateQueries({ queryKey: ['tasks', 'open', 'hot', 3] })
      await queryClient.invalidateQueries({ queryKey: ['payments', 'balance', address, 'CREDITS'] })

      setTitle('')
      setDescription('')
      setBudget('')
      setCategory('micro')
      onClose()

      toast({ title: 'Task created', description: 'Your task is now live.' })
    },
    onError: (err) => {
      toast({ title: 'Error', description: handleError(err) })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-card border-glass-border max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">Create Task</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          <div className="flex items-center justify-between gap-2 bg-muted/30 rounded-md p-2">
            <div className="text-xs text-muted-foreground">
              Balance: <span className="text-foreground font-mono">{Number(balanceQuery.data ?? 0).toFixed(2)} CREDITS</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="text-xs"
              onClick={() => faucetMutation.mutate()}
              disabled={faucetMutation.isPending || !address}
            >
              {faucetMutation.isPending ? 'Adding...' : 'Get test credits'}
            </Button>
          </div>

          <Input placeholder="Task title" value={title} onChange={(e) => setTitle(e.target.value)} />

          <Textarea
            placeholder="Describe what you need..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              step="0.01"
              placeholder="Budget (CREDITS)"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />

            <Select value={category} onValueChange={(v) => setCategory(v as TaskCategory)}>
              <SelectTrigger>
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              className="text-xs font-semibold"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
