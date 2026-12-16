import styles from './App.module.css'
import { AppHeader } from './components/AppHeader'
import { Board } from './components/Board'
import { useSession } from './hooks/useSession'
import { useTasks } from './hooks/useTasks'

export function App() {
  const { session, retry } = useSession()

  return (
    <>
      <AppHeader />
      <main>
        {session.status === 'loading' && <LoadingNotice />}
        {session.status === 'error' && <ErrorNotice message={session.message} onRetry={retry} />}
        {session.status === 'ready' && <TaskBoard key={session.userId} />}
      </main>
    </>
  )
}

/** Mounted only once there's a session, so every request is authenticated. */
function TaskBoard() {
  const { tasksByStatus, status, reload } = useTasks()

  if (status === 'loading') return <LoadingNotice />
  if (status === 'error') {
    return <ErrorNotice message="Couldn't load your tasks." onRetry={reload} />
  }
  return <Board tasksByStatus={tasksByStatus} />
}

function LoadingNotice() {
  return (
    <p className={styles.notice} role="status">
      Loading your board…
    </p>
  )
}

function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={styles.notice} role="alert">
      <p>{message}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}
