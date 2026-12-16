import { useId, type ReactNode, type Ref } from 'react'
import { STATUS_LABELS, type TaskStatus } from '../lib/constants'
import styles from './ColumnFrame.module.css'
import { StatusIcon } from './StatusIcon'

interface ColumnFrameProps {
  status: TaskStatus
  /** How many tasks are shown. Leave out while loading. */
  count?: number
  children: ReactNode
  ref?: Ref<HTMLElement>
}

/** A column's layout and heading, shared by the real and loading boards. */
export function ColumnFrame({ status, count, children, ref }: ColumnFrameProps) {
  const headingId = useId()

  return (
    <section ref={ref} className={styles.column} aria-labelledby={headingId}>
      <div className={styles.header}>
        <StatusIcon status={status} />
        <h2 id={headingId} className={styles.title}>
          {STATUS_LABELS[status]}
        </h2>
        {count !== undefined && (
          <span className={styles.count}>
            {count}
            <span className="visually-hidden"> shown</span>
          </span>
        )}
      </div>
      {children}
    </section>
  )
}
