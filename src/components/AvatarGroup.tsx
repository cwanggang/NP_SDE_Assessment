import type { TeamMemberRow } from '../types/database'
import { Avatar } from './Avatar'
import styles from './Avatar.module.css'

interface AvatarGroupProps {
  members: TeamMemberRow[]
  /** How many to show before the rest become a count. */
  max?: number
  /** Read by screen readers before the names. */
  description?: string
}

/** The first few members as avatars, then a count such as "+2". */
export function AvatarGroup({ members, max = 3, description = 'Assigned to' }: AvatarGroupProps) {
  const hidden = members.slice(max)
  const names = (list: TeamMemberRow[]) => list.map((member) => member.name).join(', ')

  return (
    <div className={styles.group} role="img" aria-label={`${description} ${names(members)}`}>
      {members.slice(0, max).map((member) => (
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
