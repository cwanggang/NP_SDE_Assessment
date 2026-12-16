import { useEffect, type ReactNode } from 'react'
import type { Task } from '../types/task'
import { Dialog } from './Dialog'
import { cardElementId } from './SortableTaskCard'
import styles from './TaskDetailPanel.module.css'

interface TaskDetailPanelProps {
  task: Task
  onClose: () => void
  children: ReactNode
}

export function TaskDetailPanel({ task, onClose, children }: TaskDetailPanelProps) {
  // If the task changed column while open, the card that was clicked is gone.
  // Focus whichever card shows the task now.
  useEffect(() => () => document.getElementById(cardElementId(task.id))?.focus(), [task.id])

  return (
    <Dialog title="Task details" variant="panel" onClose={onClose}>
      <div className={styles.sections}>{children}</div>
    </Dialog>
  )
}
