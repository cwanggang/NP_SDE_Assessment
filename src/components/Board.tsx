import type { TasksByStatus } from '../hooks/useTasks'
import { STATUS_LABELS, TASK_STATUSES } from '../lib/constants'
import type { TaskRow } from '../types/database'
import styles from './Board.module.css'
import { Column } from './Column'

interface BoardProps {
  tasksByStatus: TasksByStatus
  onOpenTask: (task: TaskRow) => void
}

export function Board({ tasksByStatus, onOpenTask }: BoardProps) {
  return (
    <div className={styles.board}>
      {TASK_STATUSES.map((status) => (
        <Column
          key={status}
          title={STATUS_LABELS[status]}
          tasks={tasksByStatus[status]}
          onOpenTask={onOpenTask}
        />
      ))}
    </div>
  )
}
