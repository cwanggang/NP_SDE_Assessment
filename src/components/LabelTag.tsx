import type { LabelRow } from '../types/database'
import styles from './LabelTag.module.css'

interface LabelTagProps {
  label: Pick<LabelRow, 'name' | 'color'>
  /** Leaves out the background, for use inside something that has its own. */
  plain?: boolean
}

export function LabelTag({ label, plain = false }: LabelTagProps) {
  return (
    <span
      className={plain ? styles.plain : styles.tag}
      style={{ color: `var(--palette-${label.color})` }}
    >
      {label.name}
    </span>
  )
}
