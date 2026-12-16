import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { TaskStatus } from '../lib/constants'
import type { Task } from '../types/task'
import styles from './Column.module.css'
import { ColumnFrame } from './ColumnFrame'
import { SortableTaskCard } from './SortableTaskCard'
import type { CardContext } from './TaskCard'

interface ColumnProps {
  status: TaskStatus
  tasks: Task[]
  /** Shown when the column has no tasks. */
  emptyText: string
  cardContext: CardContext
  onOpenTask: (task: Task) => void
}

export function Column({ status, tasks, emptyText, cardContext, onOpenTask }: ColumnProps) {
  // Makes the whole column a drop target, so cards can go into empty ones.
  const { setNodeRef } = useDroppable({ id: status })

  return (
    <ColumnFrame ref={setNodeRef} status={status} count={tasks.length}>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        {tasks.length === 0 ? (
          <p className={styles.note}>{emptyText}</p>
        ) : (
          <ul className={styles.list}>
            {tasks.map((task) => (
              <li key={task.id}>
                <SortableTaskCard task={task} context={cardContext} onOpen={onOpenTask} />
              </li>
            ))}
          </ul>
        )}
      </SortableContext>
    </ColumnFrame>
  )
}
