import type { TaskRow } from './database'

/** A task as the app uses it: its row, plus what's attached to it. */
export type Task = TaskRow & {
  labelIds: string[]
  assigneeIds: string[]
}

/** The task columns a user can type in or choose. */
export type TaskFields = Pick<
  TaskRow,
  'title' | 'description' | 'status' | 'priority' | 'due_date'
>

/** Everything the task form can change. */
export type TaskDraft = TaskFields & Pick<Task, 'labelIds' | 'assigneeIds'>
