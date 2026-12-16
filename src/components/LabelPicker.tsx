import { useRef, useState, type KeyboardEvent } from 'react'
import { useAction } from '../hooks/useAction'
import { suggestColor, type PaletteColor } from '../lib/constants'
import type { LabelInsert, LabelRow } from '../types/database'
import chipStyles from './ChipList.module.css'
import { ColorPicker } from './ColorPicker'
import { LabelTag } from './LabelTag'
import styles from './OptionList.module.css'

/** Matches the limit in the database. */
const MAX_NAME_LENGTH = 40

interface LabelPickerProps {
  labels: LabelRow[]
  selectedIds: string[]
  onChange: (selectedIds: string[]) => void
  /** These save right away, unlike the selection. Both reject on failure. */
  onCreateLabel: (label: LabelInsert) => Promise<LabelRow>
  onDeleteLabel: (id: string) => Promise<void>
}

export function LabelPicker({
  labels,
  selectedIds,
  onChange,
  onCreateLabel,
  onDeleteLabel,
}: LabelPickerProps) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [chosenColor, setChosenColor] = useState<PaletteColor | null>(null)
  const color = chosenColor ?? suggestColor(labels.length)

  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const { busy, error, setError, run } = useAction()

  function toggle(id: string) {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((selectedId) => selectedId !== id)
        : [...selectedIds, id],
    )
  }

  async function add() {
    const trimmedName = name.trim()
    nameRef.current?.focus()
    if (!trimmedName) {
      setError('Enter a name for the label.')
      return
    }
    await run(async () => {
      const label = await onCreateLabel({ name: trimmedName, color })
      onChange([...selectedIds, label.id])
      setName('')
      setChosenColor(null)
    }, "Couldn't create the label. Check your connection and try again.")
  }

  async function remove(id: string) {
    await run(async () => {
      await onDeleteLabel(id)
      onChange(selectedIds.filter((selectedId) => selectedId !== id))
      setConfirmingId(null)
      // The button that was pressed is gone, so move focus somewhere useful.
      nameRef.current?.focus()
    }, "Couldn't delete the label. Check your connection and try again.")
  }

  function handleNameKeyDown(event: KeyboardEvent) {
    // Enter would otherwise submit the task form around this picker.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    void add()
  }

  return (
    <fieldset className={styles.group}>
      <legend>
        Labels <span className={styles.optional}>(optional)</span>
      </legend>

      {labels.length > 0 && (
        <ul className={chipStyles.list}>
          {labels.map((label) =>
            label.id === confirmingId ? (
              <li key={label.id} className={chipStyles.confirm}>
                <span className={styles.text}>
                  Delete <LabelTag label={label} /> from all tasks?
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
                  onClick={() => remove(label.id)}
                  disabled={busy}
                >
                  Delete
                </button>
              </li>
            ) : (
              <li key={label.id} className={chipStyles.chip}>
                <label className={chipStyles.option}>
                  <input
                    type="checkbox"
                    className="visually-hidden"
                    checked={selectedIds.includes(label.id)}
                    onChange={() => toggle(label.id)}
                    disabled={busy}
                  />
                  <LabelTag label={label} plain />
                </label>
                <button
                  type="button"
                  className={chipStyles.remove}
                  aria-label={`Delete label ${label.name}`}
                  title="Delete label"
                  onClick={() => setConfirmingId(label.id)}
                  disabled={busy}
                >
                  ×
                </button>
              </li>
            ),
          )}
        </ul>
      )}

      <div className={styles.create}>
        <input
          ref={nameRef}
          className={styles.name}
          aria-label="New label name"
          placeholder="New label"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={handleNameKeyDown}
        />
        <button type="button" onClick={add} disabled={busy}>
          Add label
        </button>
        <ColorPicker
          label="New label color"
          value={color}
          onChange={setChosenColor}
          disabled={busy}
        />
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}
