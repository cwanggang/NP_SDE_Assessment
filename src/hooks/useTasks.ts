import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TaskStatus } from '../lib/constants'
import { positionAtEnd } from '../lib/position'
import { getSupabase } from '../lib/supabase'
import type { TaskRow } from '../types/database'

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

  /** Adds a task to the end of its column. Rejects if it couldn't be saved. */
  const createTask = useCallback(
    async (draft: TaskDraft) => {
      const column = tasks.filter((task) => task.status === draft.status)
      const position = positionAtEnd(column.map((task) => task.position))

      const { data, error } = await getSupabase()
        .from('tasks')
        .insert({ ...draft, position })
        .select()
        .single()
      if (error) throw error

      setTasks((current) => [...current, data])
    },
    [tasks],
  )

  const tasksByStatus = useMemo(() => groupByStatus(tasks), [tasks])

  return { tasksByStatus, status, reload, createTask }
}
