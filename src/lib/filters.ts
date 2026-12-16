import type { Task } from '../types/task'
import type { TaskPriority } from './constants'

export interface TaskFilters {
  /** Matched against titles, ignoring case and surrounding spaces. */
  search: string
  /** Null means any priority. */
  priority: TaskPriority | null
  /** Null means any label, or none. */
  labelId: string | null
}

export const NO_FILTERS: TaskFilters = { search: '', priority: null, labelId: null }

export function isFiltering(filters: TaskFilters): boolean {
  return filters.search.trim() !== '' || filters.priority !== null || filters.labelId !== null
}

export function matchesFilters(
  task: Pick<Task, 'title' | 'priority' | 'labelIds'>,
  filters: TaskFilters,
): boolean {
  const search = filters.search.trim().toLowerCase()
  if (search && !task.title.toLowerCase().includes(search)) return false
  if (filters.priority && task.priority !== filters.priority) return false
  if (filters.labelId && !task.labelIds.includes(filters.labelId)) return false
  return true
}
