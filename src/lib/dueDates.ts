import type { TaskRow } from '../types/database'
import { daysBetween, formatDay } from './dates'

/** A task counts as due soon from this many days ahead, through its due date. */
const DUE_SOON_DAYS = 2

export type DueState = 'overdue' | 'soon' | 'none'

/** Finished tasks are never overdue or due soon. `today` is YYYY-MM-DD. */
export function getDueState(task: Pick<TaskRow, 'due_date' | 'status'>, today: string): DueState {
  if (!task.due_date || task.status === 'done') return 'none'
  const days = daysBetween(today, task.due_date)
  if (days < 0) return 'overdue'
  return days <= DUE_SOON_DAYS ? 'soon' : 'none'
}

/** Says the state in words, so it never depends on color alone. */
export function describeDueDate(dueDate: string, state: DueState, today: string): string {
  const day = formatDay(dueDate)
  if (state === 'overdue') return `Overdue · ${day}`
  if (state === 'none') return `Due ${day}`

  const days = daysBetween(today, dueDate)
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  return `Due soon · ${day}`
}
