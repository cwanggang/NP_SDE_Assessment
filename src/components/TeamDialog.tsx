import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAction } from '../hooks/useAction'
import { suggestColor, type PaletteColor } from '../lib/constants'
import type { TeamMemberInsert, TeamMemberRow } from '../types/database'
import { Avatar } from './Avatar'
import { ColorPicker } from './ColorPicker'
import { Dialog } from './Dialog'
import styles from './OptionList.module.css'

/** Matches the limit in the database. */
const MAX_NAME_LENGTH = 60

interface TeamDialogProps {
  members: TeamMemberRow[]
  /** Both reject on failure. */
  onCreate: (member: TeamMemberInsert) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onClose: () => void
}

export function TeamDialog({ members, onCreate, onDelete, onClose }: TeamDialogProps) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [chosenColor, setChosenColor] = useState<PaletteColor | null>(null)
  const color = chosenColor ?? suggestColor(members.length)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const { busy, error, setError, run } = useAction()

  // The browser would otherwise start on the member list.
  useEffect(() => nameRef.current?.focus(), [])

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    nameRef.current?.focus()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Enter a name.')
      return
    }
    await run(async () => {
      await onCreate({ name: trimmedName, color })
      setName('')
      setChosenColor(null)
    }, "Couldn't add them. Check your connection and try again.")
  }

  async function handleRemove(id: string) {
    await run(async () => {
      await onDelete(id)
      setConfirmingId(null)
      // The button that was pressed is gone, so move focus somewhere useful.
      nameRef.current?.focus()
    }, "Couldn't remove them. Check your connection and try again.")
  }

  return (
    <Dialog title="Team" onClose={onClose}>
      <div className={styles.group}>
        <p className={styles.hint}>
          {members.length === 0
            ? 'No team members yet. Add people here, then assign them to tasks.'
            : 'People you can assign to tasks.'}
        </p>

        {members.length > 0 && (
          <ul className={styles.list}>
            {members.map((member) => (
              <li key={member.id} className={styles.row}>
                <Avatar member={member} />
                {member.id === confirmingId ? (
                  <>
                    <span className={styles.text}>
                      Remove {member.name} from the team and all tasks?
                    </span>
                    <button
                      type="button"
                      autoFocus
                      className={styles.small}
                      onClick={() => setConfirmingId(null)}
                      disabled={busy}
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      className={`button-danger ${styles.small}`}
                      onClick={() => handleRemove(member.id)}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <>
                    <span className={styles.text}>{member.name}</span>
                    <button
                      type="button"
                      className={styles.small}
                      aria-label={`Remove ${member.name}`}
                      onClick={() => setConfirmingId(member.id)}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        <form className={styles.create} onSubmit={handleAdd}>
          <input
            ref={nameRef}
            className={styles.name}
            aria-label="New member name"
            placeholder="Name"
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" disabled={busy}>
            Add member
          </button>
          <ColorPicker
            label="New member color"
            value={color}
            onChange={setChosenColor}
            disabled={busy}
          />
        </form>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.footer}>
          <button type="button" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </Dialog>
  )
}
