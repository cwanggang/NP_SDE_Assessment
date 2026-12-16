import { useComments } from '../hooks/useComments'
import { CommentForm } from './CommentForm'
import { CommentList } from './CommentList'
import { PanelSection } from './PanelSection'

interface TaskCommentsProps {
  taskId: string
}

/** Connects one task's comments to the components that show them. */
export function TaskComments({ taskId }: TaskCommentsProps) {
  const { comments, status, reload, addComment } = useComments(taskId)

  return (
    <PanelSection title="Comments" name="comments" status={status} onRetry={reload}>
      <CommentList comments={comments} />
      <CommentForm onAdd={addComment} />
    </PanelSection>
  )
}
