import { PRIORITY_LABELS } from '../lib/constants'
import { formatDay } from '../lib/dates'
import type { TaskRow } from '../types/database'
import styles from './TaskCard.module.css'

interface TaskCardProps {
  task: TaskRow
}

export function TaskCard({ task }: TaskCardProps) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>{task.title}</h3>
      <p className={styles.meta}>
        <span>{PRIORITY_LABELS[task.priority]} priority</span>
        {task.due_date && <time dateTime={task.due_date}>Due {formatDay(task.due_date)}</time>}
      </p>
    </article>
  )
}
