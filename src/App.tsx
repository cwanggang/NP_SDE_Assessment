import { useState } from 'react'
import { AppHeader } from './components/AppHeader'
import { Board } from './components/Board'
import { Dialog } from './components/Dialog'
import { EmptyState } from './components/EmptyState'
import { ErrorBanner } from './components/ErrorBanner'
import { ErrorState } from './components/ErrorState'
import { LoadingState } from './components/LoadingState'
import { TaskForm } from './components/TaskForm'
import { useSession } from './hooks/useSession'
import { useTasks, type TaskDraft } from './hooks/useTasks'
import { changedFields } from './lib/taskChanges'
import type { TaskRow } from './types/database'

export function App() {
  const { session, retry } = useSession()

  if (session.status === 'loading') return <LoadingPage />
  if (session.status === 'error') {
    return (
      <ErrorPage title="Couldn't open your board" message={session.message} onRetry={retry} />
    )
  }
  return <BoardPage key={session.userId} />
}

/** Mounted only once there's a session, so every request is authenticated. */
function BoardPage() {
  const {
    tasksByStatus,
    status,
    reload,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    moveError,
    dismissMoveError,
  } = useTasks()
  const [creating, setCreating] = useState(false)
  // A snapshot from when the form opened, used to work out what was edited.
  const [editing, setEditing] = useState<TaskRow | null>(null)

  function closeForm() {
    setCreating(false)
    setEditing(null)
  }

  async function handleCreate(draft: TaskDraft) {
    await createTask(draft)
    closeForm()
  }

  async function handleEdit(original: TaskRow, draft: TaskDraft) {
    const changes = changedFields(original, draft)
    if (Object.keys(changes).length > 0) await updateTask(original.id, changes)
    closeForm()
  }

  async function handleDelete(task: TaskRow) {
    await deleteTask(task.id)
    closeForm()
  }

  if (status === 'loading') return <LoadingPage />
  if (status === 'error') {
    return (
      <ErrorPage
        title="Couldn't load your tasks"
        message="Check your connection and try again."
        onRetry={reload}
      />
    )
  }

  const isEmpty = Object.values(tasksByStatus).every((column) => column.length === 0)

  return (
    <>
      <AppHeader
        actions={
          <button type="button" className="button-primary" onClick={() => setCreating(true)}>
            New task
          </button>
        }
      />
      <main>
        {moveError && <ErrorBanner message={moveError} onDismiss={dismissMoveError} />}
        {isEmpty && <EmptyState onCreate={() => setCreating(true)} />}
        <Board tasksByStatus={tasksByStatus} onOpenTask={setEditing} onMoveTask={moveTask} />
      </main>
      {creating && (
        <Dialog title="New task" onClose={closeForm}>
          <TaskForm submitLabel="Create task" onSubmit={handleCreate} onCancel={closeForm} />
        </Dialog>
      )}
      {editing && (
        <Dialog title="Edit task" onClose={closeForm}>
          <TaskForm
            task={editing}
            submitLabel="Save changes"
            onSubmit={(draft) => handleEdit(editing, draft)}
            onCancel={closeForm}
            onDelete={() => handleDelete(editing)}
          />
        </Dialog>
      )}
    </>
  )
}

function LoadingPage() {
  return (
    <>
      <AppHeader />
      <main>
        <LoadingState />
      </main>
    </>
  )
}

interface ErrorPageProps {
  title: string
  message: string
  onRetry: () => void
}

function ErrorPage(props: ErrorPageProps) {
  return (
    <>
      <AppHeader />
      <main>
        <ErrorState {...props} />
      </main>
    </>
  )
}
