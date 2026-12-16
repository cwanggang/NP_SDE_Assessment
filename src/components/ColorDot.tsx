import type { PaletteColor } from '../lib/constants'
import styles from './ColorDot.module.css'

interface ColorDotProps {
  color: PaletteColor
}

/** Decorative, so always show the name next to it. */
export function ColorDot({ color }: ColorDotProps) {
  return <span className={styles.dot} style={{ background: `var(--palette-${color})` }} />
}
