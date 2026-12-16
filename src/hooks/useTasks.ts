import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TaskStatus } from '../lib/constants'
import { positionAtEnd } from '../lib/position'
import { getSupabase } from '../lib/supabase'
import type { TaskRow, TaskUpdate } from '../types/database'

type LoadStatus = 'loading' | 'ready' | 'error'

/** The task fields a user can type in or choose. */
export type TaskDraft = Pick<
  TaskRow,
  'title' | 'description' | 'status' | 'priority' | 'due_date'
>

export type TasksByStatus = Record<TaskStatus, TaskRow[]>

async function fetchTasks(): Promise<TaskRow[]> {
  // No user_id filter: RLS limits the result to the current user's rows.
  const { data, error } = await getSupabase()
    .from('tasks')
    .select('*')
    .order('position')
    .order('created_at')
  if (error) throw error
  return data
}

function groupByStatus(tasks: TaskRow[]): TasksByStatus {
  const groups: TasksByStatus = { todo: [], in_progress: [], in_review: [], done: [] }
  for (const task of tasks) groups[task.status].push(task)
  for (const group of Object.values(groups)) group.sort((a, b) => a.position - b.position)
  return groups
}

/** Loads the current user's tasks. Call only once a session is ready. */
export function useTasks() {
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    fetchTasks().then(
      (rows) => {
        if (!active) return
        setTasks(rows)
        setStatus('ready')
      },
      (error: unknown) => {
        console.error('Loading tasks failed:', error)
        if (active) setStatus('error')
      },
    )

    return () => {
      active = false
    }
  }, [attempt])

  const reload = useCallback(() => {
    setStatus('loading')
    setAttempt((current) => current + 1)
  }, [])

  const endOfColumn = useCallback(
    (column: TaskStatus) =>
      positionAtEnd(tasks.filter((task) => task.status === column).map((task) => task.position)),
    [tasks],
  )

  /** Adds a task to the end of its column. Rejects if it couldn't be saved. */
  const createTask = useCallback(
    async (draft: TaskDraft) => {
      const { data, error } = await getSupabase()
        .from('tasks')
        .insert({ ...draft, position: endOfColumn(draft.status) })
        .select()
        .single()
      if (error) throw error

      setTasks((current) => [...current, data])
    },
    [endOfColumn],
  )

  /**
   * Saves only the given fields, so an edit can't undo a change made elsewhere
   * to the rest of the task. A new status moves it to the end of that column.
   * Rejects if it couldn't be saved.
   */
  const updateTask = useCallback(
    async (id: string, changes: Partial<TaskDraft>) => {
      const update: TaskUpdate = { ...changes }
      if (changes.status) update.position = endOfColumn(changes.status)

      const { data, error } = await getSupabase()
        .from('tasks')
        .update(update)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error

      setTasks((current) => current.map((task) => (task.id === id ? data : task)))
    },
    [endOfColumn],
  )

  /** Deletes a task. Rejects if it couldn't be deleted. */
  const deleteTask = useCallback(async (id: string) => {
    const { error } = await getSupabase().from('tasks').delete().eq('id', id)
    if (error) throw error

    setTasks((current) => current.filter((task) => task.id !== id))
  }, [])

  const tasksByStatus = useMemo(() => groupByStatus(tasks), [tasks])

  return { tasksByStatus, status, reload, createTask, updateTask, deleteTask }
}
