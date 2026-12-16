import { describeDueDate, getDueState, type DueState } from '../lib/dueDates'
import type { TaskRow } from '../types/database'
import styles from './DueDate.module.css'

interface DueDateProps {
  task: TaskRow
  today: string
}

const STATE_CLASSES: Record<DueState, string | undefined> = {
  overdue: styles.overdue,
  soon: styles.soon,
  none: undefined,
}

export function DueDate({ task, today }: DueDateProps) {
  if (!task.due_date) return null
  const state = getDueState(task, today)

  return (
    <time dateTime={task.due_date} className={STATE_CLASSES[state]}>
      {describeDueDate(task.due_date, state, today)}
    </time>
  )
}
