import { useRef } from 'react'
import { PRIORITY_LABELS, TASK_PRIORITIES } from '../lib/constants'
import { isFiltering, NO_FILTERS, type TaskFilters } from '../lib/filters'
import type { LabelRow } from '../types/database'
import { ColorDot } from './ColorDot'
import { FilterList } from './FilterList'
import styles from './FilterPanel.module.css'
import { PriorityIcon } from './PriorityIcon'

interface FilterPanelProps {
  filters: TaskFilters
  labels: LabelRow[]
  onChange: (filters: TaskFilters) => void
  /** For example "Showing 3 of 12". Only shown while filtering. */
  resultText?: string
  disabled?: boolean
}

export function FilterPanel({
  filters,
  labels,
  onChange,
  resultText,
  disabled = false,
}: FilterPanelProps) {
  const searchRef = useRef<HTMLInputElement>(null)
  const active = isFiltering(filters)

  function clear() {
    onChange(NO_FILTERS)
    // The Clear button is about to disappear, so keep focus somewhere useful.
    searchRef.current?.focus()
  }

  return (
    <div className={styles.panel} role="search">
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
      <FilterList
        title="Priority"
        allText="All priorities"
        options={TASK_PRIORITIES.map((priority) => ({
          value: priority,
          text: PRIORITY_LABELS[priority],
          icon: <PriorityIcon priority={priority} />,
        }))}
        value={filters.priority}
        onChange={(priority) => onChange({ ...filters, priority })}
        disabled={disabled}
      />
      {labels.length > 0 && (
        <FilterList
          title="Label"
          allText="All labels"
          options={labels.map((label) => ({
            value: label.id,
            text: label.name,
            icon: <ColorDot color={label.color} />,
          }))}
          value={filters.labelId}
          onChange={(labelId) => onChange({ ...filters, labelId })}
          disabled={disabled}
        />
      )}
      <div className={styles.result}>
        <p role="status">{active && resultText}</p>
        {active && (
          <button type="button" onClick={clear}>
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
