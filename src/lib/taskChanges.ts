import type { Task, TaskDraft } from '../types/task'

function hasSameItems(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item) => b.includes(item))
}

/** Returns only the parts of the draft that differ from the original task. */
export function changedFields(original: Task, draft: TaskDraft): Partial<TaskDraft> {
  const changes: Partial<TaskDraft> = {}
  if (draft.title !== original.title) changes.title = draft.title
  if (draft.description !== original.description) changes.description = draft.description
  if (draft.status !== original.status) changes.status = draft.status
  if (draft.priority !== original.priority) changes.priority = draft.priority
  if (draft.due_date !== original.due_date) changes.due_date = draft.due_date
  if (!hasSameItems(draft.labelIds, original.labelIds)) changes.labelIds = draft.labelIds
  if (!hasSameItems(draft.assigneeIds, original.assigneeIds)) {
    changes.assigneeIds = draft.assigneeIds
  }
  return changes
}
