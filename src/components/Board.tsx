import { STATUS_LABELS, TASK_STATUSES } from '../lib/constants'
import styles from './Board.module.css'
import { Column } from './Column'

export function Board() {
  return (
    <div className={styles.board}>
      {TASK_STATUSES.map((status) => (
        <Column key={status} title={STATUS_LABELS[status]} />
      ))}
    </div>
  )
}
