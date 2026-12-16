export const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

export const TASK_PRIORITIES = ['low', 'normal', 'high'] as const

export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
}

/** Colors for labels and team members. Each has a --palette-* CSS variable. */
export const PALETTE_COLORS = ['slate', 'clay', 'moss', 'ochre', 'plum', 'teal'] as const

export type PaletteColor = (typeof PALETTE_COLORS)[number]

/** Cycles through the palette, so items added in a row look different. */
export function suggestColor(existingCount: number): PaletteColor {
  return PALETTE_COLORS[existingCount % PALETTE_COLORS.length] ?? 'slate'
}
