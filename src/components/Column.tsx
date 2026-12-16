import { useId } from 'react'
import styles from './Column.module.css'

interface ColumnProps {
  title: string
}

export function Column({ title }: ColumnProps) {
  const headingId = useId()

  return (
    <section className={styles.column} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
    </section>
  )
}
