import {
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STATUS_LABELS, TASK_STATUSES, type TaskStatus } from '../lib/constants'
import type { TaskRow } from '../types/database'
import type { Neighbors, TasksByStatus } from './useTasks'

type TaskIds = Record<TaskStatus, string[]>

export type MoveTask = (id: string, column: TaskStatus, neighbors: Neighbors) => void

function isColumnId(id: UniqueIdentifier): id is TaskStatus {
  return TASK_STATUSES.some((status) => status === id)
}

function findColumn(ids: TaskIds, id: UniqueIdentifier): TaskStatus | undefined {
  if (isColumnId(id)) return id
  return TASK_STATUSES.find((status) => ids[status].includes(String(id)))
}

function toIds(tasksByStatus: TasksByStatus): TaskIds {
  return {
    todo: tasksByStatus.todo.map((task) => task.id),
    in_progress: tasksByStatus.in_progress.map((task) => task.id),
    in_review: tasksByStatus.in_review.map((task) => task.id),
    done: tasksByStatus.done.map((task) => task.id),
  }
}

/**
 * Drag behaviour for the board. While a card is held, `columns` previews it in
 * the column it's over. Nothing is moved for real until it's dropped.
 */
export function useBoardDrag(tasksByStatus: TasksByStatus, onMove: MoveTask) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [preview, setPreview] = useState<TaskIds | null>(null)

  const ids = useMemo(() => preview ?? toIds(tasksByStatus), [preview, tasksByStatus])
  const tasksById = useMemo(
    () => new Map(Object.values(tasksByStatus).flat().map((task) => [task.id, task])),
    [tasksByStatus],
  )

  const lastOverIdRef = useRef<UniqueIdentifier | null>(null)
  const changedColumnRef = useRef(false)

  // Once a card changes column the layout shifts. Until that has rendered,
  // what's under the pointer is unreliable.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      changedColumnRef.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [ids])

  const sensors = useSensors(
    // A few pixels of movement separates a drag from a click on the title.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // A short hold separates a drag from a swipe that scrolls the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  /** Prefers the card under the pointer, then the nearest card in that column. */
  const collisionDetection = useCallback<CollisionDetection>(
    (args) => {
      const underPointer = pointerWithin(args)
      const hits = underPointer.length > 0 ? underPointer : rectIntersection(args)
      const hit = hits.find(({ id }) => !isColumnId(id)) ?? hits[0]

      if (!hit) {
        if (changedColumnRef.current) lastOverIdRef.current = args.active.id
        return lastOverIdRef.current === null ? [] : [{ id: lastOverIdRef.current }]
      }

      let overId = hit.id
      if (isColumnId(overId)) {
        const cardIds = ids[overId]
        const nearest = closestCenter({
          ...args,
          droppableContainers: args.droppableContainers.filter(({ id }) =>
            cardIds.includes(String(id)),
          ),
        })[0]
        if (nearest) overId = nearest.id
      }
      lastOverIdRef.current = overId
      return [{ id: overId }]
    },
    [ids],
  )

  function reset() {
    setActiveId(null)
    setPreview(null)
    lastOverIdRef.current = null
  }

  function onDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id))
    setPreview(toIds(tasksByStatus))
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return
    const id = String(active.id)
    const from = findColumn(ids, id)
    const to = findColumn(ids, over.id)
    // Reordering within a column is previewed by the sortable list itself.
    if (!from || !to || from === to) return

    const overIndex = ids[to].indexOf(String(over.id))
    const top = active.rect.current.translated?.top ?? 0
    const isBelow = top > over.rect.top + over.rect.height / 2
    const index = overIndex === -1 ? ids[to].length : overIndex + (isBelow ? 1 : 0)

    changedColumnRef.current = true
    setPreview({
      ...ids,
      [from]: ids[from].filter((taskId) => taskId !== id),
      [to]: [...ids[to].slice(0, index), id, ...ids[to].slice(index)],
    })
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const id = String(active.id)
    const column = findColumn(ids, id)
    reset()
    if (!over || !column) return

    const fromIndex = ids[column].indexOf(id)
    const overIndex = ids[column].indexOf(String(over.id))
    const order = overIndex === -1 ? ids[column] : arrayMove(ids[column], fromIndex, overIndex)
    const index = order.indexOf(id)

    if (tasksByStatus[column].findIndex((task) => task.id === id) === index) return
    onMove(id, column, {
      above: order[index - 1] ?? null,
      below: order[index + 1] ?? null,
    })
  }

  const columns = useMemo(() => {
    const toTasks = (status: TaskStatus) =>
      ids[status].flatMap((id): TaskRow[] => {
        const task = tasksById.get(id)
        return task ? [task] : []
      })
    return {
      todo: toTasks('todo'),
      in_progress: toTasks('in_progress'),
      in_review: toTasks('in_review'),
      done: toTasks('done'),
    }
  }, [ids, tasksById])

  // Spoken to screen readers. The defaults would read out task IDs.
  const titleOf = (id: UniqueIdentifier) => tasksById.get(String(id))?.title ?? 'task'
  const describe = (id: UniqueIdentifier, overId: UniqueIdentifier) => {
    const column = findColumn(ids, overId)
    if (!column) return ''
    const overIndex = ids[column].indexOf(String(overId))
    const place = overIndex === -1 ? 'at the end' : `at position ${overIndex + 1}`
    return `${titleOf(id)} is in ${STATUS_LABELS[column]}, ${place}.`
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? describe(active.id, over.id) : undefined),
    onDragEnd: ({ active, over }) =>
      over ? `Dropped. ${describe(active.id, over.id)}` : `Dropped ${titleOf(active.id)}.`,
    onDragCancel: ({ active }) => `Cancelled. ${titleOf(active.id)} is back where it was.`,
  }

  return {
    columns,
    activeTask: activeId === null ? null : (tasksById.get(activeId) ?? null),
    contextProps: {
      sensors,
      collisionDetection,
      onDragStart,
      onDragOver,
      onDragEnd,
      onDragCancel: reset,
      accessibility: { announcements },
    },
  }
}
