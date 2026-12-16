import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { TaskStatus } from '../lib/constants'
import { planMove, positionAtEnd } from '../lib/position'
import { getSupabase } from '../lib/supabase'
import type { TaskRow, TaskUpdate } from '../types/database'

type LoadStatus = 'loading' | 'ready' | 'error'

/** The task fields a user can type in or choose. */
export type TaskDraft = Pick<
  TaskRow,
  'title' | 'description' | 'status' | 'priority' | 'due_date'
>

export type TasksByStatus = Record<TaskStatus, TaskRow[]>

/**
 * The tasks a card was dropped between, or null where there isn't one. While
 * filtering these are the visible ones, so hidden tasks may sit between them.
 */
export interface Neighbors {
  above: string | null
  below: string | null
}

/** Where a task sits on the board. */
type Placement = Pick<TaskRow, 'status' | 'position'>

/** A task with moves still being saved, and where the database last had it. */
interface PendingMove {
  saved: Placement
  count: number
}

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

async function saveTask(id: string, update: TaskUpdate): Promise<TaskRow> {
  const { data, error } = await getSupabase()
    .from('tasks')
    .update(update)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

function groupByStatus(tasks: TaskRow[]): TasksByStatus {
  const groups: TasksByStatus = { todo: [], in_progress: [], in_review: [], done: [] }
  for (const task of tasks) groups[task.status].push(task)
  for (const group of Object.values(groups)) group.sort((a, b) => a.position - b.position)
  return groups
}

/** Loads and changes the current user's tasks. Call only once a session is ready. */
export function useTasks() {
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  const [moveError, setMoveError] = useState<string | null>(null)

  const queueRef = useRef<Promise<unknown>>(Promise.resolve())
  const pendingMovesRef = useRef(new Map<string, PendingMove>())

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

  const tasksByStatus = useMemo(() => groupByStatus(tasks), [tasks])

  /** Runs changes one at a time, so an older save can't land after a newer one. */
  const enqueue = useCallback(<T>(job: () => Promise<T>): Promise<T> => {
    const result = queueRef.current.then(job)
    queueRef.current = result.catch(() => undefined)
    return result
  }, [])

  const endOfColumn = useCallback(
    (column: TaskStatus) => positionAtEnd(tasksByStatus[column].map((task) => task.position)),
    [tasksByStatus],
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

      const saved = await enqueue(() => saveTask(id, update))

      const pending = pendingMovesRef.current.get(id)
      if (pending) pending.saved = { status: saved.status, position: saved.position }
      setTasks((current) => current.map((task) => (task.id === id ? saved : task)))
    },
    [endOfColumn, enqueue],
  )

  /** Deletes a task. Rejects if it couldn't be deleted. */
  const deleteTask = useCallback(
    async (id: string) => {
      await enqueue(async () => {
        const { error } = await getSupabase().from('tasks').delete().eq('id', id)
        if (error) throw error
      })
      setTasks((current) => current.filter((task) => task.id !== id))
    },
    [enqueue],
  )

  const place = useCallback((placements: Map<string, Placement>) => {
    setTasks((current) =>
      current.map((task) => {
        const placement = placements.get(task.id)
        return placement ? { ...task, ...placement } : task
      }),
    )
  }, [])

  /**
   * Moves a task directly below the card above it, or directly above the card
   * below it if it was dropped first, or to the end if it has no neighbors.
   * Shows the result immediately, then saves it. If saving fails, only the
   * tasks in this move go back to where the database has them.
   */
  const moveTask = useCallback(
    (id: string, column: TaskStatus, { above, below }: Neighbors) => {
      const moved = tasks.find((task) => task.id === id)
      if (!moved) return

      const others = tasksByStatus[column].filter((task) => task.id !== id)
      const indexOf = (neighborId: string) => others.findIndex((task) => task.id === neighborId)
      let index = others.length
      if (above) index = indexOf(above) + 1
      else if (below) index = Math.max(indexOf(below), 0)
      const updates = planMove(others, id, index).map((update) => ({
        id: update.id,
        placement: { status: column, position: update.position },
      }))

      const pendingMoves = pendingMovesRef.current
      for (const update of updates) {
        const pending = pendingMoves.get(update.id)
        const task = tasks.find((candidate) => candidate.id === update.id)
        if (pending) pending.count += 1
        else if (task) {
          pendingMoves.set(update.id, {
            saved: { status: task.status, position: task.position },
            count: 1,
          })
        }
      }

      setMoveError(null)
      place(new Map(updates.map((update) => [update.id, update.placement])))

      enqueue(async () => {
        let failed = false
        try {
          for (const update of updates) {
            await saveTask(update.id, update.placement)
            const pending = pendingMoves.get(update.id)
            if (pending) pending.saved = update.placement
          }
        } catch (error) {
          console.error('Moving task failed:', error)
          failed = true
        }

        // Settle on what the database has, unless a newer move is on its way.
        const settled = new Map<string, Placement>()
        for (const update of updates) {
          const pending = pendingMoves.get(update.id)
          if (!pending) continue
          pending.count -= 1
          if (pending.count > 0) continue
          settled.set(update.id, pending.saved)
          pendingMoves.delete(update.id)
        }
        place(settled)
        if (failed && settled.has(id)) {
          setMoveError(`Couldn't move “${moved.title}”. Check your connection and try again.`)
        }
      })
    },
    [enqueue, place, tasks, tasksByStatus],
  )

  const dismissMoveError = useCallback(() => setMoveError(null), [])

  return {
    tasksByStatus,
    status,
    reload,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    moveError,
    dismissMoveError,
  }
}
