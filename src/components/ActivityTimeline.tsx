import { describeActivity } from '../lib/activity'
import { formatDateTime, formatRelativeTime } from '../lib/dates'
import type { ActivityRow } from '../types/database'
import styles from './ActivityTimeline.module.css'

interface ActivityTimelineProps {
  /** Newest first. */
  activity: ActivityRow[]
  now: Date
}

export function ActivityTimeline({ activity, now }: ActivityTimelineProps) {
  if (activity.length === 0) return <p className={styles.empty}>No activity yet.</p>

  return (
    <ol className={styles.timeline}>
      {activity.map((event) => (
        <li key={event.id}>
          {describeActivity(event)}
          <span className={styles.time}>
            {' · '}
            <time dateTime={event.created_at} title={formatDateTime(event.created_at)}>
              {formatRelativeTime(event.created_at, now)}
            </time>
          </span>
        </li>
      ))}
    </ol>
  )
}
