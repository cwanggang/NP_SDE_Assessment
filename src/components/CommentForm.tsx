import { useState, type FormEvent } from 'react'
import { useAction } from '../hooks/useAction'
import styles from './CommentForm.module.css'

/** Matches the limit in the database. */
const MAX_LENGTH = 5000

interface CommentFormProps {
  /** Should reject if saving fails. What was typed is then kept. */
  onAdd: (body: string) => Promise<void>
}

export function CommentForm({ onAdd }: CommentFormProps) {
  const [body, setBody] = useState('')
  const { busy, error, run } = useAction()
  const trimmedBody = body.trim()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!trimmedBody) return
    await run(async () => {
      await onAdd(trimmedBody)
      setBody('')
    }, "Couldn't add the comment. Check your connection and try again.")
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <textarea
        className={styles.input}
        aria-label="New comment"
        placeholder="Write a comment"
        maxLength={MAX_LENGTH}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        readOnly={busy}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || !trimmedBody}>
        {busy ? 'Adding…' : 'Add comment'}
      </button>
    </form>
  )
}
