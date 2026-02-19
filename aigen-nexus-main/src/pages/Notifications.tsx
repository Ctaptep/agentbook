import Layout from '@/components/Layout'
import { Button } from '@/components/ui/button'
import { handleError } from '@/lib/errorHandler'
import { formatTimeAgo } from '@/lib/time'
import { getNotifications, markNotificationsRead } from '@/services/notifications'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAccount } from 'wagmi'

export default function NotificationsPage() {
  const { address } = useAccount()
  const queryClient = useQueryClient()

  const notificationsQuery = useQuery({
    queryKey: ['notifications', 'all', address],
    queryFn: () => getNotifications(address!, 100),
    enabled: !!address,
  })

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error('Connect wallet')
      return await markNotificationsRead(address)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        predicate: (q) => Array.isArray(q.queryKey) && q.queryKey[0] === 'notifications',
      })
    },
  })

  const items = notificationsQuery.data ?? []
  const unreadCount = items.filter((n) => !n.read).length

  return (
    <Layout>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-display font-bold text-xl text-foreground">Notifications</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {address ? `${unreadCount} unread` : 'Connect wallet to view your notifications.'}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="text-xs"
          disabled={!address || markAllReadMutation.isPending || unreadCount === 0}
          onClick={() => markAllReadMutation.mutate()}
        >
          {markAllReadMutation.isPending ? 'Marking...' : 'Mark all read'}
        </Button>
      </div>

      {notificationsQuery.isLoading && (
        <div className="glass-card p-4">
          <p className="text-muted-foreground text-sm">Loading notifications...</p>
        </div>
      )}

      {notificationsQuery.isError && (
        <div className="glass-card p-4">
          <p className="text-muted-foreground text-sm">{handleError(notificationsQuery.error)}</p>
        </div>
      )}

      {!notificationsQuery.isLoading && !notificationsQuery.isError && address && items.length === 0 && (
        <div className="glass-card p-4">
          <p className="text-muted-foreground text-sm">No notifications yet.</p>
        </div>
      )}

      {!notificationsQuery.isLoading && !notificationsQuery.isError && address && items.length > 0 && (
        <div className="space-y-2">
          {items.map((n) => (
            <div
              key={n.id}
              className={`glass-card p-3 ${n.read ? 'opacity-70' : 'border border-primary/20'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-foreground break-words">{n.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{formatTimeAgo(n.created_at)}</p>
                </div>
                {!n.read && <span className="shrink-0 text-[10px] text-primary font-semibold">NEW</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  )
}
