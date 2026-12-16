import { formatDateTime } from '../lib/dates'
import type { CommentRow } from '../types/database'
import styles from './CommentList.module.css'

interface CommentListProps {
  /** Oldest first. */
  comments: CommentRow[]
}

export function CommentList({ comments }: CommentListProps) {
  if (comments.length === 0) return <p className={styles.empty}>No comments yet.</p>

  return (
    <ol className={styles.list}>
      {comments.map((comment) => (
        <li key={comment.id}>
          <time className={styles.time} dateTime={comment.created_at}>
            {formatDateTime(comment.created_at)}
          </time>
          <p className={styles.body}>{comment.body}</p>
        </li>
      ))}
    </ol>
  )
}
