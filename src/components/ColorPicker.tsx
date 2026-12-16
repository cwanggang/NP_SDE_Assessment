import { useId } from 'react'
import { PALETTE_COLORS, type PaletteColor } from '../lib/constants'
import styles from './ColorPicker.module.css'

interface ColorPickerProps {
  /** Names the group for screen readers, such as "Label color". */
  label: string
  value: PaletteColor
  onChange: (color: PaletteColor) => void
  disabled?: boolean
}

export function ColorPicker({ label, value, onChange, disabled }: ColorPickerProps) {
  const name = useId()

  return (
    <div className={styles.swatches} role="radiogroup" aria-label={label}>
      {PALETTE_COLORS.map((color) => (
        <input
          key={color}
          type="radio"
          name={name}
          className={styles.swatch}
          style={{ background: `var(--palette-${color})` }}
          aria-label={color}
          title={color}
          checked={color === value}
          onChange={() => onChange(color)}
          disabled={disabled}
        />
      ))}
    </div>
  )
}
