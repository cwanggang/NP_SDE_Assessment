import { PRIORITY_LABELS } from '../lib/constants'
import type { TaskRow } from '../types/database'
import { DueDate } from './DueDate'
import styles from './TaskCard.module.css'

interface TaskCardProps {
  task: TaskRow
  /** Today as YYYY-MM-DD, for working out what's overdue. */
  today: string
  onOpen: (task: TaskRow) => void
}

export function TaskCard({ task, today, onOpen }: TaskCardProps) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>
        <button type="button" className={styles.open} onClick={() => onOpen(task)}>
          {task.title}
        </button>
      </h3>
      <p className={styles.meta}>
        <span>{PRIORITY_LABELS[task.priority]} priority</span>
        <DueDate task={task} today={today} />
      </p>
    </article>
  )
}
