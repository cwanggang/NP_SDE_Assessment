import type { TeamMemberRow } from '../types/database'
import { Avatar } from './Avatar'
import styles from './OptionList.module.css'

interface AssigneePickerProps {
  members: TeamMemberRow[]
  selectedIds: string[]
  onChange: (selectedIds: string[]) => void
}

export function AssigneePicker({ members, selectedIds, onChange }: AssigneePickerProps) {
  function toggle(id: string) {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((selectedId) => selectedId !== id)
        : [...selectedIds, id],
    )
  }

  return (
    <fieldset className={styles.group}>
      <legend>
        Assignees <span className={styles.optional}>(optional)</span>
      </legend>
      {members.length === 0 ? (
        <p className={styles.hint}>No team members yet. Add people from “Team” on the board.</p>
      ) : (
        <ul className={styles.list}>
          {members.map((member) => (
            <li key={member.id} className={styles.row}>
              <label className={styles.option}>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(member.id)}
                  onChange={() => toggle(member.id)}
                />
                <Avatar member={member} />
                <span className={styles.text}>{member.name}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  )
}
