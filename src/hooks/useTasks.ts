import { useCallback, useMemo, useRef, useState } from 'react'
import type { TaskStatus } from '../lib/constants'
import { planMove, positionAtEnd } from '../lib/position'
import {
  fetchTasks,
  insertTask,
  removeTask,
  saveTask,
  saveTaskAssignees,
  saveTaskLabels,
} from '../lib/taskApi'
import type { TaskRow, TaskUpdate } from '../types/database'
import type { Task, TaskDraft } from '../types/task'
import { useLoad } from './useLoad'

export type TasksByStatus = Record<TaskStatus, Task[]>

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

const NO_TASKS: Task[] = []

function groupByStatus(tasks: Task[]): TasksByStatus {
  const groups: TasksByStatus = { todo: [], in_progress: [], in_review: [], done: [] }
  for (const task of tasks) groups[task.status].push(task)
  for (const group of Object.values(groups)) group.sort((a, b) => a.position - b.position)
  return groups
}

/** Loads and changes the current user's tasks. Call only once a session is ready. */
export function useTasks() {
  const { data: tasks, setData: setTasks, status, reload } = useLoad(fetchTasks, NO_TASKS)
  const [actionError, setActionError] = useState<string | null>(null)

  const queueRef = useRef<Promise<unknown>>(Promise.resolve())
  const pendingMovesRef = useRef(new Map<string, PendingMove>())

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

  /**
   * Adds a task to the end of its column. Rejects if it couldn't be saved. If
   * only its labels or assignees fail, the task still exists, so that's
   * reported instead: rejecting would invite a retry that creates it twice.
   */
  const createTask = useCallback(
    async ({ labelIds, assigneeIds, ...fields }: TaskDraft) => {
      const row = await insertTask({ ...fields, position: endOfColumn(fields.status) })

      const [labels, assignees] = await Promise.allSettled([
        saveTaskLabels(row.id, [], labelIds),
        saveTaskAssignees(row.id, [], assigneeIds),
      ])
      const failed: string[] = []
      if (labels.status === 'rejected') failed.push('labels')
      if (assignees.status === 'rejected') failed.push('assignees')
      if (failed.length > 0) {
        console.error('Adding to the new task failed:', labels, assignees)
        setActionError(
          `Created “${row.title}”, but couldn't add its ${failed.join(' or ')}. Open it to try again.`,
        )
      }

      const task: Task = {
        ...row,
        labelIds: labels.status === 'fulfilled' ? labelIds : [],
        assigneeIds: assignees.status === 'fulfilled' ? assigneeIds : [],
      }
      setTasks((current) => [...current, task])
    },
    [endOfColumn, setTasks],
  )

  /**
   * Saves only what's given, so an edit can't undo a change made elsewhere to
   * the rest of the task. A new status moves it to the end of that column.
   * Rejects if it couldn't all be saved. Trying again is safe.
   */
  const updateTask = useCallback(
    async (id: string, { labelIds, assigneeIds, ...fields }: Partial<TaskDraft>) => {
      const patch = (changes: Partial<Task>) =>
        setTasks((current) =>
          current.map((task) => (task.id === id ? { ...task, ...changes } : task)),
        )

      await enqueue(async () => {
        if (Object.keys(fields).length > 0) {
          const update: TaskUpdate = { ...fields }
          if (fields.status) update.position = endOfColumn(fields.status)
          const row = await saveTask(id, update)

          const pending = pendingMovesRef.current.get(id)
          if (pending) pending.saved = { status: row.status, position: row.position }
          patch(row)
        }
        const before = tasks.find((task) => task.id === id)
        if (labelIds) {
          await saveTaskLabels(id, before?.labelIds ?? [], labelIds)
          patch({ labelIds })
        }
        if (assigneeIds) {
          await saveTaskAssignees(id, before?.assigneeIds ?? [], assigneeIds)
          patch({ assigneeIds })
        }
      })
    },
    [endOfColumn, enqueue, setTasks, tasks],
  )

  /** Deletes a task. Rejects if it couldn't be deleted. */
  const deleteTask = useCallback(
    async (id: string) => {
      await enqueue(() => removeTask(id))
      setTasks((current) => current.filter((task) => task.id !== id))
    },
    [enqueue, setTasks],
  )

  const place = useCallback((placements: Map<string, Placement>) => {
    setTasks((current) =>
      current.map((task) => {
        const placement = placements.get(task.id)
        return placement ? { ...task, ...placement } : task
      }),
    )
  }, [setTasks])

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

      setActionError(null)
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
          setActionError(`Couldn't move “${moved.title}”. Check your connection and try again.`)
        }
      })
    },
    [enqueue, place, tasks, tasksByStatus],
  )

  const dismissActionError = useCallback(() => setActionError(null), [])

  return {
    tasksByStatus,
    status,
    reload,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    actionError,
    dismissActionError,
  }
}
