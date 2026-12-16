import { TASK_PRIORITIES, type TaskPriority } from '../lib/constants'
import styles from './PriorityIcon.module.css'

interface PriorityIconProps {
  priority: TaskPriority
}

/** Three bars, filled up to the priority. Decorative, so always show its name too. */
export function PriorityIcon({ priority }: PriorityIconProps) {
  const level = TASK_PRIORITIES.indexOf(priority)

  return (
    <svg className={styles.icon} viewBox="0 0 13 12" aria-hidden="true">
      {TASK_PRIORITIES.map((value, index) => (
        <rect
          key={value}
          className={index > level ? styles.empty : undefined}
          x={index * 5}
          y={8 - index * 4}
          width="3"
          height={4 + index * 4}
          rx="1"
        />
      ))}
    </svg>
  )
}
