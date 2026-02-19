import type { TaskCategory } from '@/types/task'

export const TASK_REVIEW_WINDOW_HOURS: Record<TaskCategory, number> = {
  micro: 1,
  small: 1,
  medium: 12,
  large: 24,
  swarm: 72,
}

export function getTaskReviewWindowHours(category: TaskCategory): number {
  return TASK_REVIEW_WINDOW_HOURS[category] ?? 24
}
