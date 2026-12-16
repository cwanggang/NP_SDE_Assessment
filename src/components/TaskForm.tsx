import { useId, useRef, useState, type FormEvent } from 'react'
import { useAction } from '../hooks/useAction'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from '../lib/constants'
import { changedFields } from '../lib/taskChanges'
import type { LabelInsert, LabelRow, TeamMemberRow } from '../types/database'
import type { Task, TaskDraft } from '../types/task'
import { AssigneePicker } from './AssigneePicker'
import { LabelPicker } from './LabelPicker'
import styles from './TaskForm.module.css'

interface TaskFormProps {
  /** The task as last saved, when editing. Leave out to start from a blank form. */
  task?: Task
  labels: LabelRow[]
  onCreateLabel: (label: LabelInsert) => Promise<LabelRow>
  onDeleteLabel: (id: string) => Promise<void>
  members: TeamMemberRow[]
  submitLabel: string
  /** Should reject if saving fails. The form then stays open with its input. */
  onSubmit: (draft: TaskDraft) => Promise<void>
  /** Shows a cancel button when provided. */
  onCancel?: () => void
  /** Shows a delete button when provided. Should reject if deleting fails. */
  onDelete?: () => Promise<void>
}

export function TaskForm({
  task,
  labels,
  onCreateLabel,
  onDeleteLabel,
  members,
  submitLabel,
  onSubmit,
  onCancel,
  onDelete,
}: TaskFormProps) {
  const id = useId()
  const titleRef = useRef<HTMLInputElement>(null)
  const dueDateRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'normal')
  const [dueDate, setDueDate] = useState(task?.due_date ?? '')
  const [labelIds, setLabelIds] = useState(task?.labelIds ?? [])
  const [assigneeIds, setAssigneeIds] = useState(task?.assigneeIds ?? [])

  const [titleError, setTitleError] = useState<string | null>(null)
  const [dueDateError, setDueDateError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [savedOnce, setSavedOnce] = useState(false)
  const { busy, error: actionError, setError: setActionError, run } = useAction()

  const draft: TaskDraft = {
    title: title.trim(),
    description: description.trim() || null,
    status,
    priority,
    due_date: dueDate || null,
    labelIds,
    assigneeIds,
  }
  const hasUnsavedChanges = task !== undefined && Object.keys(changedFields(task, draft)).length > 0

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    // A half-typed date reads as an empty value, so ask the input itself.
    const dueDateInvalid = dueDateRef.current?.validity.valid === false

    setTitleError(draft.title ? null : 'Enter a title.')
    setDueDateError(dueDateInvalid ? 'Enter a full, valid date.' : null)
    setActionError(null)
    if (!draft.title) {
      titleRef.current?.focus()
      return
    }
    if (dueDateInvalid) {
      dueDateRef.current?.focus()
      return
    }

    await run(async () => {
      await onSubmit(draft)
      setSavedOnce(true)
    }, "Couldn't save the task. Check your connection and try again.")
  }

  async function handleDelete() {
    if (!onDelete) return
    await run(onDelete, "Couldn't delete the task. Check your connection and try again.")
  }

  return (
    <form
      className={task ? `${styles.form} ${styles.detail}` : styles.form}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className={`${styles.field} ${styles.title}`}>
        {/* In the detail panel the title is large enough to speak for itself. */}
        <label htmlFor={`${id}-title`} className={task && 'visually-hidden'}>
          Title
        </label>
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
            Due date {!task && <span className={styles.optional}>(optional)</span>}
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

      <AssigneePicker members={members} selectedIds={assigneeIds} onChange={setAssigneeIds} />

      <LabelPicker
        labels={labels}
        selectedIds={labelIds}
        onChange={setLabelIds}
        onCreateLabel={onCreateLabel}
        onDeleteLabel={onDeleteLabel}
      />

      {actionError && (
        <p className={styles.error} role="alert">
          {actionError}
        </p>
      )}

      {onDelete && confirmingDelete ? (
        <div className={styles.actions} role="group" aria-label="Confirm delete">
          <p className={styles.confirmText}>Delete this task? This can't be undone.</p>
          <button
            type="button"
            autoFocus
            onClick={() => setConfirmingDelete(false)}
            disabled={busy}
          >
            Keep task
          </button>
          <button
            type="button"
            className="button-danger"
            onClick={handleDelete}
            disabled={busy}
          >
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      ) : (
        <div className={styles.actions}>
          {onDelete && (
            <button
              type="button"
              className={`button-danger ${styles.delete}`}
              onClick={() => setConfirmingDelete(true)}
              disabled={busy}
            >
              Delete task
            </button>
          )}
          {task && (
            <p className={styles.saveState} role="status">
              {hasUnsavedChanges ? 'Unsaved changes' : savedOnce && 'Saved'}
            </p>
          )}
          {onCancel && (
            <button type="button" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
          )}
          <button type="submit" className="button-primary" disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </button>
        </div>
      )}
    </form>
  )
}
