import { useActivity } from '../hooks/useActivity'
import { useNow } from '../hooks/useNow'
import type { Task } from '../types/task'
import { ActivityTimeline } from './ActivityTimeline'
import { PanelSection } from './PanelSection'

interface TaskActivityProps {
  /** The task as last saved. */
  task: Task
}

/** Connects one task's history to the timeline that shows it. */
export function TaskActivity({ task }: TaskActivityProps) {
  const { activity, status, reload } = useActivity(task)
  const now = useNow()

  return (
    <PanelSection title="Activity" name="activity" status={status} onRetry={reload}>
      <ActivityTimeline activity={activity} now={now} />
    </PanelSection>
  )
}
