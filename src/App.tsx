import styles from './App.module.css'
import { AppHeader } from './components/AppHeader'
import { Board } from './components/Board'
import { useSession } from './hooks/useSession'

export function App() {
  const { session, retry } = useSession()

  return (
    <>
      <AppHeader />
      <main>
        {session.status === 'loading' && (
          <p className={styles.notice} role="status">
            Loading your board…
          </p>
        )}
        {session.status === 'error' && (
          <div className={styles.notice} role="alert">
            <p>{session.message}</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {session.status === 'ready' && <Board />}
      </main>
    </>
  )
}
