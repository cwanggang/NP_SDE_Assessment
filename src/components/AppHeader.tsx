import type { ReactNode } from 'react'
import styles from './AppHeader.module.css'

interface AppHeaderProps {
  /** A line shown under the title. */
  details?: ReactNode
  /** Controls shown on the right, once the board is usable. */
  actions?: ReactNode
}

export function AppHeader({ details, actions }: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.heading}>
        <h1 className={styles.title}>Task Board</h1>
        {details}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
