import type { ActivityRow, EditedField } from '../types/database'
import { STATUS_LABELS } from './constants'

const FIELD_NAMES: Record<EditedField, string> = {
  title: 'title',
  description: 'description',
  priority: 'priority',
  due_date: 'due date',
}

const listFormat = new Intl.ListFormat('en', { type: 'conjunction' })

/** Says what happened, such as "Moved from To Do → In Progress". */
export function describeActivity(activity: ActivityRow): string {
  switch (activity.event_type) {
    case 'created': {
      // Unknown for tasks that are older than the activity log.
      const { status } = activity.details
      return status ? `Created in ${STATUS_LABELS[status]}` : 'Created'
    }
    case 'status_changed': {
      const { from, to } = activity.details
      return `Moved from ${STATUS_LABELS[from]} → ${STATUS_LABELS[to]}`
    }
    case 'edited':
      return `Edited ${listFormat.format(activity.details.fields.map((field) => FIELD_NAMES[field]))}`
    case 'assigned':
      return `Assigned ${activity.details.member_name}`
    case 'unassigned':
      return `Unassigned ${activity.details.member_name}`
  }
}
