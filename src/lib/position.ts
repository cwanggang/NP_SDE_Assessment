/*
 * Tasks are ordered within a column by a fractional position. Dropping a task
 * between two others gives it their midpoint, so a move normally saves one row.
 */

/** Gap left between neighbours when there is nothing to fit between. */
const POSITION_STEP = 1024

/** Halving a gap smaller than this risks running out of number precision. */
const MIN_GAP = 1e-6

export interface Positioned {
  id: string
  position: number
}

/** Position that places a task after every one of the given positions. */
export function positionAtEnd(positions: number[]): number {
  return positions.reduce((max, position) => Math.max(max, position), 0) + POSITION_STEP
}

/**
 * Works out the positions to save so that task `id` lands at `index` in a
 * column. `column` is in order and doesn't include the task itself.
 *
 * If there's no room at that spot, the tasks below it move to fresh positions
 * past the end of the column. Updates are listed bottom task first, so the
 * column stays in order even if saving stops partway through.
 */
export function planMove(column: Positioned[], id: string, index: number): Positioned[] {
  const previous = column[index - 1]
  const next = column[index]

  if (!next) return [{ id, position: positionAtEnd(column.map((task) => task.position)) }]
  if (!previous) return [{ id, position: next.position - POSITION_STEP }]
  if (next.position - previous.position >= MIN_GAP) {
    return [{ id, position: (previous.position + next.position) / 2 }]
  }

  const start = positionAtEnd(column.map((task) => task.position))
  const below = column.slice(index).map((task, offset) => ({
    id: task.id,
    position: start + POSITION_STEP * (offset + 1),
  }))
  return [...below.reverse(), { id, position: start }]
}
