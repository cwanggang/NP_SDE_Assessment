import { useEffect, useId, useRef, type ReactNode } from 'react'
import styles from './Dialog.module.css'

interface DialogProps {
  title: string
  onClose: () => void
  /** "panel" fills the right side of the screen and has its own close button. */
  variant?: 'center' | 'panel'
  children: ReactNode
}

/** A modal dialog that is open for as long as it's rendered. */
export function Dialog({ title, onClose, variant = 'center', children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<Element | null>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    // Already open on StrictMode's second run in development.
    if (dialog && !dialog.open) {
      openerRef.current = document.activeElement
      dialog.showModal()
    }
    return () => {
      // Unmounting skips the browser's own focus handling, so do it here.
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${styles[variant]}`}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {variant === 'panel' && (
          <button type="button" onClick={onClose}>
            Close
          </button>
        )}
      </div>
      {children}
    </dialog>
  )
}
