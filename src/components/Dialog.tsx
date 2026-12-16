import { useEffect, useId, useRef, type ReactNode } from 'react'
import styles from './Dialog.module.css'

interface DialogProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** A modal dialog that is open for as long as it's rendered. */
export function Dialog({ title, onClose, children }: DialogProps) {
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
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      {children}
    </dialog>
  )
}
