import type { ReactNode } from 'react'
import styles from './AppShell.module.css'

interface AppShellProps {
  /** A line shown under the title. */
  details?: ReactNode
  /** The main action, shown once the board is usable. */
  action?: ReactNode
  /** The rest of the sidebar. */
  sidebar?: ReactNode
  children: ReactNode
}

/** The page layout: a sidebar beside the content, or above it on small screens. */
export function AppShell({ details, action, sidebar, children }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.sidebar}>
        <div className={styles.heading}>
          <h1 className={styles.title}>Task Board</h1>
          {details}
        </div>
        {action}
        {sidebar}
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  )
}
