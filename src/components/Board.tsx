import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useBoardDrag, type MoveTask } from '../hooks/useBoardDrag'
import type { TasksByStatus } from '../hooks/useTasks'
import { STATUS_LABELS, TASK_STATUSES } from '../lib/constants'
import type { TaskRow } from '../types/database'
import styles from './Board.module.css'
import { Column } from './Column'
import { TaskCard } from './TaskCard'

interface BoardProps {
  tasksByStatus: TasksByStatus
  /** Shown in columns that have no tasks. */
  emptyText: string
  today: string
  onOpenTask: (task: TaskRow) => void
  onMoveTask: MoveTask
}

export function Board({ tasksByStatus, emptyText, today, onOpenTask, onMoveTask }: BoardProps) {
  const { columns, activeTask, contextProps } = useBoardDrag(tasksByStatus, onMoveTask)

  return (
    <DndContext {...contextProps}>
      <div className={styles.board}>
        {TASK_STATUSES.map((status) => (
          <Column
            key={status}
            status={status}
            title={STATUS_LABELS[status]}
            tasks={columns[status]}
            emptyText={emptyText}
            today={today}
            onOpenTask={onOpenTask}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeTask && <TaskCard task={activeTask} today={today} onOpen={onOpenTask} />}
      </DragOverlay>
    </DndContext>
  )
}
