import styles from './Notice.module.css'

interface NoMatchesStateProps {
  onClear: () => void
}

export function NoMatchesState({ onClear }: NoMatchesStateProps) {
  return (
    <div className={styles.notice}>
      <h2 className={styles.title}>No tasks match</h2>
      <p className={styles.message}>Try a different search, or clear the filters.</p>
      <button type="button" onClick={onClear}>
        Show all tasks
      </button>
    </div>
  )
}
