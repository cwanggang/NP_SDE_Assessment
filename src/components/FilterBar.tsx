import { useRef } from 'react'
import { PRIORITY_LABELS, TASK_PRIORITIES, type TaskPriority } from '../lib/constants'
import { isFiltering, NO_FILTERS, type TaskFilters } from '../lib/filters'
import styles from './FilterBar.module.css'

interface FilterBarProps {
  filters: TaskFilters
  onChange: (filters: TaskFilters) => void
  /** For example "Showing 3 of 12". Only shown while filtering. */
  resultText?: string
  disabled?: boolean
}

export function FilterBar({ filters, onChange, resultText, disabled = false }: FilterBarProps) {
  const searchRef = useRef<HTMLInputElement>(null)
  const active = isFiltering(filters)

  function clear() {
    onChange(NO_FILTERS)
    // The Clear button is about to disappear, so keep focus somewhere useful.
    searchRef.current?.focus()
  }

  return (
    <div className={styles.bar} role="search">
      <input
        ref={searchRef}
        type="search"
        className={styles.search}
        aria-label="Search tasks by title"
        placeholder="Search by title"
        value={filters.search}
        onChange={(event) => onChange({ ...filters, search: event.target.value })}
        disabled={disabled}
      />
      <select
        aria-label="Filter by priority"
        value={filters.priority ?? ''}
        onChange={(event) =>
          onChange({ ...filters, priority: (event.target.value || null) as TaskPriority | null })
        }
        disabled={disabled}
      >
        <option value="">All priorities</option>
        {TASK_PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>
            {PRIORITY_LABELS[priority]} priority
          </option>
        ))}
      </select>
      {active && (
        <button type="button" onClick={clear}>
          Clear
        </button>
      )}
      <p className={styles.result} role="status">
        {active && resultText}
      </p>
    </div>
  )
}
