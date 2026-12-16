import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { TaskStatus } from '../lib/constants'
import type { TaskRow } from '../types/database'
import styles from './Column.module.css'
import { ColumnFrame } from './ColumnFrame'
import { SortableTaskCard } from './SortableTaskCard'

interface ColumnProps {
  status: TaskStatus
  title: string
  tasks: TaskRow[]
  /** Shown when the column has no tasks. */
  emptyText: string
  today: string
  onOpenTask: (task: TaskRow) => void
}

export function Column({ status, title, tasks, emptyText, today, onOpenTask }: ColumnProps) {
  // Makes the whole column a drop target, so cards can go into empty ones.
  const { setNodeRef } = useDroppable({ id: status })

  return (
    <ColumnFrame ref={setNodeRef} title={title}>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        {tasks.length === 0 ? (
          <p className={styles.note}>{emptyText}</p>
        ) : (
          <ul className={styles.list}>
            {tasks.map((task) => (
              <li key={task.id}>
                <SortableTaskCard task={task} today={today} onOpen={onOpenTask} />
              </li>
            ))}
          </ul>
        )}
      </SortableContext>
    </ColumnFrame>
  )
}
