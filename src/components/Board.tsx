import type { TasksByStatus } from '../hooks/useTasks'
import { STATUS_LABELS, TASK_STATUSES } from '../lib/constants'
import styles from './Board.module.css'
import { Column } from './Column'

interface BoardProps {
  tasksByStatus: TasksByStatus
}

export function Board({ tasksByStatus }: BoardProps) {
  return (
    <div className={styles.board}>
      {TASK_STATUSES.map((status) => (
        <Column key={status} title={STATUS_LABELS[status]} tasks={tasksByStatus[status]} />
      ))}
    </div>
  )
}
