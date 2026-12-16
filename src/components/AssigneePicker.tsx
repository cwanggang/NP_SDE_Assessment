import type { TeamMemberRow } from '../types/database'
import { Avatar } from './Avatar'
import chipStyles from './ChipList.module.css'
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
        <p className={styles.hint}>No team members yet. Add people from “Team” in the sidebar.</p>
      ) : (
        <ul className={chipStyles.list}>
          {members.map((member) => (
            <li key={member.id} className={chipStyles.chip}>
              <label className={chipStyles.option}>
                <input
                  type="checkbox"
                  className="visually-hidden"
                  checked={selectedIds.includes(member.id)}
                  onChange={() => toggle(member.id)}
                />
                <Avatar member={member} />
                <span>{member.name}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  )
}
