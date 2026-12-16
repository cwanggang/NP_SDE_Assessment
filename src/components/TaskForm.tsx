import { useId, useRef, useState, type FormEvent } from 'react'
import type { TaskDraft } from '../hooks/useTasks'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from '../lib/constants'
import styles from './TaskForm.module.css'

interface TaskFormProps {
  submitLabel: string
  /** Should reject if saving fails. The form then stays open with its input. */
  onSubmit: (draft: TaskDraft) => Promise<void>
  onCancel: () => void
}

export function TaskForm({ submitLabel, onSubmit, onCancel }: TaskFormProps) {
  const id = useId()
  const titleRef = useRef<HTMLInputElement>(null)
  const dueDateRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('todo')
  const [priority, setPriority] = useState<TaskPriority>('normal')
  const [dueDate, setDueDate] = useState('')

  const [titleError, setTitleError] = useState<string | null>(null)
  const [dueDateError, setDueDateError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  // State updates land on the next render, so a ref blocks instant resubmits.
  const savingRef = useRef(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (savingRef.current) return

    const trimmedTitle = title.trim()
    // A half-typed date reads as an empty value, so ask the input itself.
    const dueDateInvalid = dueDateRef.current?.validity.valid === false

    setTitleError(trimmedTitle ? null : 'Enter a title.')
    setDueDateError(dueDateInvalid ? 'Enter a full, valid date.' : null)
    setSaveError(null)
    if (!trimmedTitle) {
      titleRef.current?.focus()
      return
    }
    if (dueDateInvalid) {
      dueDateRef.current?.focus()
      return
    }

    savingRef.current = true
    setSaving(true)
    try {
      await onSubmit({
        title: trimmedTitle,
        description: description.trim() || null,
        status,
        priority,
        due_date: dueDate || null,
      })
    } catch (error) {
      console.error('Saving task failed:', error)
      setSaveError("Couldn't save the task. Check your connection and try again.")
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor={`${id}-title`}>Title</label>
        <input
          ref={titleRef}
          id={`${id}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoComplete="off"
          required
          aria-invalid={titleError !== null}
          aria-describedby={titleError ? `${id}-title-error` : undefined}
        />
        {titleError && (
          <p id={`${id}-title-error`} className={styles.error}>
            {titleError}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-description`}>
          Description <span className={styles.optional}>(optional)</span>
        </label>
        <textarea
          id={`${id}-description`}
          className={styles.description}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={`${id}-status`}>Status</label>
          <select
            id={`${id}-status`}
            value={status}
            onChange={(event) => setStatus(event.target.value as TaskStatus)}
          >
            {TASK_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-priority`}>Priority</label>
          <select
            id={`${id}-priority`}
            value={priority}
            onChange={(event) => setPriority(event.target.value as TaskPriority)}
          >
            {TASK_PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {PRIORITY_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-due-date`}>
            Due date <span className={styles.optional}>(optional)</span>
          </label>
          <input
            ref={dueDateRef}
            id={`${id}-due-date`}
            type="date"
            max="9999-12-31"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            aria-invalid={dueDateError !== null}
            aria-describedby={dueDateError ? `${id}-due-date-error` : undefined}
          />
          {dueDateError && (
            <p id={`${id}-due-date-error`} className={styles.error}>
              {dueDateError}
            </p>
          )}
        </div>
      </div>

      {saveError && (
        <p className={styles.error} role="alert">
          {saveError}
        </p>
      )}

      <div className={styles.actions}>
        <button type="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="button-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
