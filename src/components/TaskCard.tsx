import { PRIORITY_LABELS } from '../lib/constants'
import type { LabelRow, TeamMemberRow } from '../types/database'
import type { Task } from '../types/task'
import { AvatarGroup } from './AvatarGroup'
import { DueDate } from './DueDate'
import { LabelTag } from './LabelTag'
import { PriorityIcon } from './PriorityIcon'
import styles from './TaskCard.module.css'

/** Board-wide data that every card needs. */
export interface CardContext {
  /** Today as YYYY-MM-DD, for working out what's overdue. */
  today: string
  labels: LabelRow[]
  members: TeamMemberRow[]
}

interface TaskCardProps {
  task: Task
  context: CardContext
  onOpen: (task: Task) => void
}

export function TaskCard({ task, context, onOpen }: TaskCardProps) {
  const labels = context.labels.filter((label) => task.labelIds.includes(label.id))
  const assignees = context.members.filter((member) => task.assigneeIds.includes(member.id))

  return (
    // The title button covers keyboards: pressing it also counts as a click here.
    <article className={styles.card} onClick={() => onOpen(task)}>
      <h3 className={styles.title}>
        <button type="button" className={styles.open}>
          {task.title}
        </button>
      </h3>
      <p className={styles.meta}>
        <span className={styles.priority}>
          <PriorityIcon priority={task.priority} />
          {PRIORITY_LABELS[task.priority]}
          <span className="visually-hidden"> priority</span>
        </span>
        <DueDate task={task} today={context.today} />
      </p>
      {(labels.length > 0 || assignees.length > 0) && (
        <div className={styles.footer}>
          {labels.length > 0 && (
            <ul className={styles.labels} aria-label="Labels">
              {labels.map((label) => (
                <li key={label.id}>
                  <LabelTag label={label} />
                </li>
              ))}
            </ul>
          )}
          {assignees.length > 0 && (
            <div className={styles.assignees}>
              <AvatarGroup members={assignees} />
            </div>
          )}
        </div>
      )}
    </article>
  )
}
