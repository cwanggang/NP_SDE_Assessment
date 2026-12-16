import type { TaskInsert, TaskRow, TaskUpdate } from '../types/database'
import type { Task } from '../types/task'
import { getSupabase } from './supabase'

/*
 * Requests for tasks and what's attached to them. No query filters by user_id:
 * RLS limits every one to the current user's rows. All of these reject on error.
 */

export async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await getSupabase()
    .from('tasks')
    .select('*, task_labels(label_id), task_assignees(member_id)')
    .order('position')
    .order('created_at')
  if (error) throw error

  return data.map(({ task_labels, task_assignees, ...row }) => ({
    ...row,
    labelIds: task_labels.map((link) => link.label_id),
    assigneeIds: task_assignees.map((link) => link.member_id),
  }))
}

export async function insertTask(task: TaskInsert): Promise<TaskRow> {
  const { data, error } = await getSupabase().from('tasks').insert(task).select().single()
  if (error) throw error
  return data
}

export async function saveTask(id: string, update: TaskUpdate): Promise<TaskRow> {
  const { data, error } = await getSupabase()
    .from('tasks')
    .update(update)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function removeTask(id: string): Promise<void> {
  const { error } = await getSupabase().from('tasks').delete().eq('id', id)
  if (error) throw error
}

function diff(before: string[], after: string[]) {
  return {
    added: after.filter((id) => !before.includes(id)),
    removed: before.filter((id) => !after.includes(id)),
  }
}

/** Adds and removes only what changed. Safe to repeat if it fails partway. */
export async function saveTaskLabels(
  taskId: string,
  before: string[],
  after: string[],
): Promise<void> {
  const { added, removed } = diff(before, after)

  if (added.length > 0) {
    const { error } = await getSupabase()
      .from('task_labels')
      .upsert(
        added.map((labelId) => ({ task_id: taskId, label_id: labelId })),
        { onConflict: 'task_id,label_id', ignoreDuplicates: true },
      )
    if (error) throw error
  }
  if (removed.length > 0) {
    const { error } = await getSupabase()
      .from('task_labels')
      .delete()
      .eq('task_id', taskId)
      .in('label_id', removed)
    if (error) throw error
  }
}

/** Adds and removes only what changed. Safe to repeat if it fails partway. */
export async function saveTaskAssignees(
  taskId: string,
  before: string[],
  after: string[],
): Promise<void> {
  const { added, removed } = diff(before, after)

  if (added.length > 0) {
    const { error } = await getSupabase()
      .from('task_assignees')
      .upsert(
        added.map((memberId) => ({ task_id: taskId, member_id: memberId })),
        { onConflict: 'task_id,member_id', ignoreDuplicates: true },
      )
    if (error) throw error
  }
  if (removed.length > 0) {
    const { error } = await getSupabase()
      .from('task_assignees')
      .delete()
      .eq('task_id', taskId)
      .in('member_id', removed)
    if (error) throw error
  }
}
