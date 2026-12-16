import type { TaskStatus } from '../lib/constants'
import styles from './StatusIcon.module.css'

/** How much of the circle is filled. */
const PROGRESS: Record<TaskStatus, number> = { todo: 0, in_progress: 0.5, in_review: 0.75, done: 1 }

interface StatusIconProps {
  status: TaskStatus
}

/** A circle that fills up towards Done. Decorative, so always show the status name too. */
export function StatusIcon({ status }: StatusIconProps) {
  return (
    <svg className={styles.icon} viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r="6" strokeWidth="1.5" />
      {/* A stroke as wide as the circle draws a pie slice. */}
      <circle
        cx="7"
        cy="7"
        r="2"
        strokeWidth="4"
        pathLength="1"
        strokeDasharray={`${PROGRESS[status]} 1`}
        transform="rotate(-90 7 7)"
      />
    </svg>
  )
}
