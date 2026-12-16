import type { TaskRow } from '../types/database'
import { getDueState } from './dueDates'

export interface Summary {
  total: number
  completed: number
  overdue: number
}

export function summarize(tasks: TaskRow[], today: string): Summary {
  return {
    total: tasks.length,
    completed: tasks.filter((task) => task.status === 'done').length,
    overdue: tasks.filter((task) => getDueState(task, today) === 'overdue').length,
  }
}
