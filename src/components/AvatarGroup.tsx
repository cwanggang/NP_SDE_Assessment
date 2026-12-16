import type { TeamMemberRow } from '../types/database'
import { Avatar } from './Avatar'
import styles from './Avatar.module.css'

const MAX_AVATARS = 3

interface AvatarGroupProps {
  members: TeamMemberRow[]
}

/** The first few assignees as avatars, then a count such as "+2". */
export function AvatarGroup({ members }: AvatarGroupProps) {
  const hidden = members.slice(MAX_AVATARS)
  const names = (list: TeamMemberRow[]) => list.map((member) => member.name).join(', ')

  return (
    <div className={styles.group} role="img" aria-label={`Assigned to ${names(members)}`}>
      {members.slice(0, MAX_AVATARS).map((member) => (
        <Avatar key={member.id} member={member} />
      ))}
      {hidden.length > 0 && (
        <span className={styles.more} title={names(hidden)} aria-hidden="true">
          +{hidden.length}
        </span>
      )}
    </div>
  )
}
