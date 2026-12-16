import type { Summary } from '../lib/summary'
import styles from './BoardSummary.module.css'

interface BoardSummaryProps {
  /** Leave out while loading. */
  summary?: Summary
}

export function BoardSummary({ summary }: BoardSummaryProps) {
  if (!summary) return <p className={styles.summary}>Loading…</p>

  return (
    <p className={styles.summary}>
      {summary.total} total · {summary.completed} completed ·{' '}
      <span className={summary.overdue > 0 ? styles.overdue : undefined}>
        {summary.overdue} overdue
      </span>
    </p>
  )
}
