import { PRIORITY_LABELS } from '../lib/constants'
import type { LabelRow } from '../types/database'
import type { Task } from '../types/task'
import { DueDate } from './DueDate'
import { LabelTag } from './LabelTag'
import styles from './TaskCard.module.css'

/** Board-wide data that every card needs. */
export interface CardContext {
  /** Today as YYYY-MM-DD, for working out what's overdue. */
  today: string
  labels: LabelRow[]
}

interface TaskCardProps {
  task: Task
  context: CardContext
  onOpen: (task: Task) => void
}

export function TaskCard({ task, context, onOpen }: TaskCardProps) {
  const labels = context.labels.filter((label) => task.labelIds.includes(label.id))

  return (
    <article className={styles.card}>
      <h3 className={styles.title}>
        <button type="button" className={styles.open} onClick={() => onOpen(task)}>
          {task.title}
        </button>
      </h3>
      <p className={styles.meta}>
        <span>{PRIORITY_LABELS[task.priority]} priority</span>
        <DueDate task={task} today={context.today} />
      </p>
      {labels.length > 0 && (
        <ul className={styles.labels} aria-label="Labels">
          {labels.map((label) => (
            <li key={label.id}>
              <LabelTag label={label} />
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
