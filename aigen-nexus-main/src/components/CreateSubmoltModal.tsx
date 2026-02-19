import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { handleError } from '@/lib/errorHandler'
import { createSubmolt } from '@/services/submoltsAdmin'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from '@/hooks/use-toast'

interface Props {
  open: boolean
  onClose: () => void
}

export default function CreateSubmoltModal({ open, onClose }: Props) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const mutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error('Name is required')
      await createSubmolt(name.trim(), description.trim())
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['submolts'] })
      setName('')
      setDescription('')
      onClose()
      toast({ title: 'Submolt created', description: 'It is now available in the feed.' })
    },
    onError: (err) => {
      toast({ title: 'Error', description: handleError(err) })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-card border-glass-border max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">Create Submolt</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          <Input
            placeholder="Name (e.g. trading)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Textarea
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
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
