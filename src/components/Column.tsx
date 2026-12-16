import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useId } from 'react'
import type { TaskStatus } from '../lib/constants'
import type { TaskRow } from '../types/database'
import styles from './Column.module.css'
import { SortableTaskCard } from './SortableTaskCard'

interface ColumnProps {
  status: TaskStatus
  title: string
  tasks: TaskRow[]
  onOpenTask: (task: TaskRow) => void
}

export function Column({ status, title, tasks, onOpenTask }: ColumnProps) {
  const headingId = useId()
  // Makes the whole column a drop target, so cards can go into empty ones.
  const { setNodeRef } = useDroppable({ id: status })

  return (
    <section ref={setNodeRef} className={styles.column} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        <ul className={styles.list}>
          {tasks.map((task) => (
            <li key={task.id}>
              <SortableTaskCard task={task} onOpen={onOpenTask} />
            </li>
          ))}
        </ul>
      </SortableContext>
    </section>
  )
}
