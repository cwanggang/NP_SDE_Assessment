import { getInitials } from '../lib/initials'
import type { TeamMemberRow } from '../types/database'
import styles from './Avatar.module.css'

interface AvatarProps {
  member: Pick<TeamMemberRow, 'name' | 'color'>
}

/**
 * Initials on the member's color, with their full name on hover. Hidden from
 * screen readers, so always show or describe the name alongside it.
 */
export function Avatar({ member }: AvatarProps) {
  return (
    <span
      className={styles.avatar}
      style={{ background: `var(--palette-${member.color})` }}
      title={member.name}
      aria-hidden="true"
    >
      {getInitials(member.name)}
    </span>
  )
}
