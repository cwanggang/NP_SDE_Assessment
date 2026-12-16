import type { LabelRow } from '../types/database'
import styles from './LabelTag.module.css'

interface LabelTagProps {
  label: Pick<LabelRow, 'name' | 'color'>
}

export function LabelTag({ label }: LabelTagProps) {
  return (
    <span className={styles.tag} style={{ color: `var(--palette-${label.color})` }}>
      {label.name}
    </span>
  )
}
