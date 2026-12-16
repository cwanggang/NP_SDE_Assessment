import { useId, type ReactNode } from 'react'
import type { LoadStatus } from '../hooks/useLoad'
import styles from './PanelSection.module.css'

interface PanelSectionProps {
  title: string
  /** What's being loaded, in lowercase, for the loading and error text. */
  name: string
  status: LoadStatus
  onRetry: () => void
  /** Shown once loaded. */
  children: ReactNode
}

/** Part of the detail panel that loads by itself, so one failing doesn't block the rest. */
export function PanelSection({ title, name, status, onRetry, children }: PanelSectionProps) {
  const headingId = useId()

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.title}>
        {title}
      </h3>
      {status === 'loading' && (
        <p className={styles.note} role="status">
          Loading {name}…
        </p>
      )}
      {status === 'error' && (
        <div className={styles.error} role="alert">
          <p>Couldn't load {name}.</p>
          <button type="button" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}
      {status === 'ready' && children}
    </section>
  )
}
