import { STATUS_LABELS, TASK_STATUSES } from '../lib/constants'
import { NO_FILTERS } from '../lib/filters'
import boardStyles from './Board.module.css'
import columnStyles from './Column.module.css'
import { ColumnFrame } from './ColumnFrame'
import { FilterBar } from './FilterBar'

/** The board's outline, so nothing jumps when the tasks arrive. */
export function LoadingState() {
  return (
    <>
      <p className="visually-hidden" role="status">
        Loading your board…
      </p>
      <div aria-hidden="true">
        <FilterBar filters={NO_FILTERS} labels={[]} onChange={() => undefined} disabled />
        <div className={boardStyles.board}>
          {TASK_STATUSES.map((status) => (
            <ColumnFrame key={status} title={STATUS_LABELS[status]}>
              <p className={columnStyles.note}>Loading…</p>
            </ColumnFrame>
          ))}
        </div>
      </div>
    </>
  )
}
