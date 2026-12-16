import type { TaskRow } from '../types/database'
import type { TaskPriority } from './constants'

export interface TaskFilters {
  /** Matched against titles, ignoring case and surrounding spaces. */
  search: string
  /** Null means any priority. */
  priority: TaskPriority | null
}

export const NO_FILTERS: TaskFilters = { search: '', priority: null }

export function isFiltering(filters: TaskFilters): boolean {
  return filters.search.trim() !== '' || filters.priority !== null
}

export function matchesFilters(
  task: Pick<TaskRow, 'title' | 'priority'>,
  filters: TaskFilters,
): boolean {
  const search = filters.search.trim().toLowerCase()
  if (search && !task.title.toLowerCase().includes(search)) return false
  if (filters.priority && task.priority !== filters.priority) return false
  return true
}
