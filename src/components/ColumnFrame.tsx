import { useId, type ReactNode, type Ref } from 'react'
import styles from './ColumnFrame.module.css'

interface ColumnFrameProps {
  title: string
  children: ReactNode
  ref?: Ref<HTMLElement>
}

/** A column's outline and heading, shared by the real and loading boards. */
export function ColumnFrame({ title, children, ref }: ColumnFrameProps) {
  const headingId = useId()

  return (
    <section ref={ref} className={styles.column} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
      {children}
    </section>
  )
}
