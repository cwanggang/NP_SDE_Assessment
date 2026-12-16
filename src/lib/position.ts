/** Gap between neighbouring tasks when one is added to the end of a column. */
const POSITION_STEP = 1024

/** Position that places a task after every one of the given positions. */
export function positionAtEnd(positions: number[]): number {
  return positions.reduce((max, position) => Math.max(max, position), 0) + POSITION_STEP
}
