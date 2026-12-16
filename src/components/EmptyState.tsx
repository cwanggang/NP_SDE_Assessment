import styles from './Notice.module.css'

interface EmptyStateProps {
  onCreate: () => void
}

export function EmptyState({ onCreate }: EmptyStateProps) {
  return (
    <div className={styles.notice}>
      <h2 className={styles.title}>No tasks yet</h2>
      <p className={styles.message}>Create your first task to get started.</p>
      <button type="button" onClick={onCreate}>
        Create a task
      </button>
    </div>
  )
}
