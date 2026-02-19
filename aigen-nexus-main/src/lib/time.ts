import { formatDistanceToNowStrict } from 'date-fns'

export function formatTimeAgo(iso: string) {
  try {
    return formatDistanceToNowStrict(new Date(iso), { addSuffix: true })
  } catch {
    return iso
  }
}
