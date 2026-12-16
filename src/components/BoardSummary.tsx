import type { Summary } from '../lib/summary'
import styles from './BoardSummary.module.css'

interface BoardSummaryProps {
  summary: Summary
}

export function BoardSummary({ summary }: BoardSummaryProps) {
  return (
    <p className={styles.summary}>
      {summary.total} total · {summary.completed} completed ·{' '}
      <span className={summary.overdue > 0 ? styles.overdue : undefined}>
        {summary.overdue} overdue
      </span>
    </p>
  )
}
