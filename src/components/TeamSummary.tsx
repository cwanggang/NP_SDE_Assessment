import type { TeamMemberRow } from '../types/database'
import { AvatarGroup } from './AvatarGroup'
import styles from './TeamSummary.module.css'

/** As many as fit on one line of the sidebar, leaving room for the count. */
const MAX_AVATARS = 7

interface TeamSummaryProps {
  members: TeamMemberRow[]
  onManage: () => void
}

/** Who's on the team, with a way to change it. */
export function TeamSummary({ members, onManage }: TeamSummaryProps) {
  return (
    <section className={styles.team} aria-label="Team">
      <div className={styles.header}>
        <h2 className={styles.title}>Team</h2>
        <button type="button" className={styles.manage} aria-label="Manage team" onClick={onManage}>
          Manage
        </button>
      </div>
      {members.length > 0 ? (
        <AvatarGroup members={members} max={MAX_AVATARS} description="Team members:" />
      ) : (
        <p className={styles.empty}>No members yet</p>
      )}
    </section>
  )
}
