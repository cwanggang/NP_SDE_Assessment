import { useMemo, useState } from 'react'
import { AppHeader } from './components/AppHeader'
import { Board } from './components/Board'
import { BoardSummary } from './components/BoardSummary'
import { Dialog } from './components/Dialog'
import { EmptyState } from './components/EmptyState'
import { ErrorBanner } from './components/ErrorBanner'
import { ErrorState } from './components/ErrorState'
import { FilterBar } from './components/FilterBar'
import { LoadingState } from './components/LoadingState'
import { NoMatchesState } from './components/NoMatchesState'
import { TaskForm } from './components/TaskForm'
import { useSession } from './hooks/useSession'
import { useTasks, type TaskDraft } from './hooks/useTasks'
import { useToday } from './hooks/useToday'
import { isFiltering, matchesFilters, NO_FILTERS } from './lib/filters'
import { summarize } from './lib/summary'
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
  const today = useToday()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [creating, setCreating] = useState(false)
  // A snapshot from when the form opened, used to work out what was edited.
  const [editing, setEditing] = useState<TaskRow | null>(null)

  const allTasks = useMemo(() => Object.values(tasksByStatus).flat(), [tasksByStatus])
  const visibleByStatus = useMemo(
    () => ({
      todo: tasksByStatus.todo.filter((task) => matchesFilters(task, filters)),
      in_progress: tasksByStatus.in_progress.filter((task) => matchesFilters(task, filters)),
      in_review: tasksByStatus.in_review.filter((task) => matchesFilters(task, filters)),
      done: tasksByStatus.done.filter((task) => matchesFilters(task, filters)),
    }),
    [tasksByStatus, filters],
  )

  function closeForm() {
    setCreating(false)
    setEditing(null)
  }

  async function handleCreate(draft: TaskDraft) {
    await createTask(draft)
    // Otherwise the new task would be hidden, as if it hadn't been saved.
    if (!matchesFilters(draft, filters)) setFilters(NO_FILTERS)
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

  const isEmpty = allTasks.length === 0
  const filtering = isFiltering(filters)
  const visibleCount = Object.values(visibleByStatus).flat().length

  return (
    <>
      <AppHeader
        details={<BoardSummary summary={summarize(allTasks, today)} />}
        actions={
          <button type="button" className="button-primary" onClick={() => setCreating(true)}>
            New task
          </button>
        }
      />
      <main>
        {moveError && <ErrorBanner message={moveError} onDismiss={dismissMoveError} />}
        {isEmpty ? (
          <EmptyState onCreate={() => setCreating(true)} />
        ) : (
          <FilterBar
            filters={filters}
            onChange={setFilters}
            resultText={`Showing ${visibleCount} of ${allTasks.length}`}
          />
        )}
        {!isEmpty && visibleCount === 0 ? (
          <NoMatchesState onClear={() => setFilters(NO_FILTERS)} />
        ) : (
          <Board
            tasksByStatus={visibleByStatus}
            emptyText={filtering && !isEmpty ? 'No matching tasks' : 'No tasks'}
            today={today}
            onOpenTask={setEditing}
            onMoveTask={moveTask}
          />
        )}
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
