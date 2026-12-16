import styles from './AppHeader.module.css'

export function AppHeader() {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>Task Board</h1>
    </header>
  )
}
