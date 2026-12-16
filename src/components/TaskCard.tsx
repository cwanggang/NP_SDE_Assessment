import { PRIORITY_LABELS } from '../lib/constants'
import { formatDay } from '../lib/dates'
import type { TaskRow } from '../types/database'
import styles from './TaskCard.module.css'

interface TaskCardProps {
  task: TaskRow
  onOpen: (task: TaskRow) => void
}

export function TaskCard({ task, onOpen }: TaskCardProps) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>
        <button type="button" className={styles.open} onClick={() => onOpen(task)}>
          {task.title}
        </button>
      </h3>
      <p className={styles.meta}>
        <span>{PRIORITY_LABELS[task.priority]} priority</span>
        {task.due_date && <time dateTime={task.due_date}>Due {formatDay(task.due_date)}</time>}
      </p>
    </article>
  )
}
