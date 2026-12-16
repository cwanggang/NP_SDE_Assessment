import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useCallback } from 'react'
import type { Task } from '../types/task'
import styles from './SortableTaskCard.module.css'
import { TaskCard, type CardContext } from './TaskCard'

interface SortableTaskCardProps {
  task: Task
  context: CardContext
  onOpen: (task: Task) => void
}

/** The ID of a card's element, for returning focus to it. */
export function cardElementId(taskId: string): string {
  return `task-${taskId}`
}

/** A card that can be picked up anywhere on its surface, or from the keyboard. */
export function SortableTaskCard({ task, context, onOpen }: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    // Not role="button": the card contains a real button that opens the task.
    attributes: { role: 'group', roleDescription: 'draggable task' },
  })

  // As the activator, only keys pressed on the card itself start a drag. Keys
  // pressed on the title button inside it open the task.
  const setRefs = useCallback(
    (element: HTMLElement | null) => {
      setNodeRef(element)
      setActivatorNodeRef(element)
    },
    [setNodeRef, setActivatorNodeRef],
  )

  return (
    <div
      ref={setRefs}
      id={cardElementId(task.id)}
      className={isDragging ? `${styles.handle} ${styles.dragging}` : styles.handle}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={task.title}
    >
      <TaskCard task={task} context={context} onOpen={onOpen} />
    </div>
  )
}
