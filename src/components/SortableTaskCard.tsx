import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { TaskRow } from '../types/database'
import styles from './SortableTaskCard.module.css'
import { TaskCard } from './TaskCard'

interface SortableTaskCardProps {
  task: TaskRow
  today: string
  onOpen: (task: TaskRow) => void
}

/** A card that can be picked up anywhere on its surface, or from the keyboard. */
export function SortableTaskCard({ task, today, onOpen }: SortableTaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    // Not role="button": the card contains a real button that opens the task.
    attributes: { role: 'group', roleDescription: 'draggable task' },
  })

  return (
    <div
      ref={setNodeRef}
      className={isDragging ? `${styles.handle} ${styles.dragging}` : styles.handle}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={task.title}
    >
      <TaskCard task={task} today={today} onOpen={onOpen} />
    </div>
  )
}
