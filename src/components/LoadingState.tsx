import { STATUS_LABELS, TASK_STATUSES } from '../lib/constants'
import boardStyles from './Board.module.css'
import columnStyles from './Column.module.css'
import { ColumnFrame } from './ColumnFrame'

/** The board's outline, so nothing jumps when the tasks arrive. */
export function LoadingState() {
  return (
    <>
      <p className="visually-hidden" role="status">
        Loading your board…
      </p>
      <div className={boardStyles.board} aria-hidden="true">
        {TASK_STATUSES.map((status) => (
          <ColumnFrame key={status} title={STATUS_LABELS[status]}>
            <p className={columnStyles.note}>Loading…</p>
          </ColumnFrame>
        ))}
      </div>
    </>
  )
}
