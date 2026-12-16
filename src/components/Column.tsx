import { useId } from 'react'
import type { TaskRow } from '../types/database'
import styles from './Column.module.css'
import { TaskCard } from './TaskCard'

interface ColumnProps {
  title: string
  tasks: TaskRow[]
  onOpenTask: (task: TaskRow) => void
}

export function Column({ title, tasks, onOpenTask }: ColumnProps) {
  const headingId = useId()

  return (
    <section className={styles.column} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
      <ul className={styles.list}>
        {tasks.map((task) => (
          <li key={task.id}>
            <TaskCard task={task} onOpen={onOpenTask} />
          </li>
        ))}
      </ul>
    </section>
  )
}
