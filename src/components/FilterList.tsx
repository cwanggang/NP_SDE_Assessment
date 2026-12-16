import { useId, type ReactNode } from 'react'
import styles from './FilterList.module.css'

interface FilterOption<Value extends string> {
  value: Value
  text: string
  icon: ReactNode
}

interface FilterListProps<Value extends string> {
  title: string
  /** The choice that turns this filter off. */
  allText: string
  options: FilterOption<Value>[]
  /** Null means no filter. */
  value: Value | null
  onChange: (value: Value | null) => void
  disabled?: boolean
}

/** One filter as a list where a single choice is active at a time. */
export function FilterList<Value extends string>({
  title,
  allText,
  options,
  value,
  onChange,
  disabled,
}: FilterListProps<Value>) {
  const name = useId()
  const choices = [{ value: null, text: allText, icon: null }, ...options]

  return (
    <fieldset className={styles.group} disabled={disabled}>
      <legend className={styles.title}>{title}</legend>
      <div className={styles.options}>
        {choices.map((choice) => (
          <label key={choice.value ?? ''} className={styles.option}>
            <input
              type="radio"
              name={name}
              className="visually-hidden"
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
            />
            {choice.icon && <span className={styles.icon}>{choice.icon}</span>}
            <span className={styles.text}>{choice.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
