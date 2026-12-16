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
import { TeamDialog } from './components/TeamDialog'
import { useLabels } from './hooks/useLabels'
import { useSession } from './hooks/useSession'
import { useTasks } from './hooks/useTasks'
import { useTeamMembers } from './hooks/useTeamMembers'
import { useToday } from './hooks/useToday'
import { isFiltering, matchesFilters, NO_FILTERS } from './lib/filters'
import { summarize } from './lib/summary'
import { changedFields } from './lib/taskChanges'
import type { Task, TaskDraft } from './types/task'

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
    actionError,
    dismissActionError,
  } = useTasks()
  const { labels, createLabel, deleteLabel, ...labelsLoad } = useLabels()
  const { members, createMember, deleteMember, ...membersLoad } = useTeamMembers()
  const today = useToday()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [managingTeam, setManagingTeam] = useState(false)
  const [creating, setCreating] = useState(false)
  // A snapshot from when the form opened, used to work out what was edited.
  const [editing, setEditing] = useState<Task | null>(null)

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

  async function handleEdit(original: Task, draft: TaskDraft) {
    const changes = changedFields(original, draft)
    if (Object.keys(changes).length > 0) await updateTask(original.id, changes)
    closeForm()
  }

  async function handleDelete(task: Task) {
    await deleteTask(task.id)
    closeForm()
  }

  async function handleDeleteLabel(id: string) {
    await deleteLabel(id)
    // A filter on a deleted label would hide tasks with no way to see why.
    setFilters((current) => (current.labelId === id ? { ...current, labelId: null } : current))
  }

  function retryLoad() {
    if (status === 'error') reload()
    if (labelsLoad.status === 'error') labelsLoad.reload()
    if (membersLoad.status === 'error') membersLoad.reload()
  }

  const loadStatuses = [status, labelsLoad.status, membersLoad.status]
  if (loadStatuses.includes('error')) {
    return (
      <ErrorPage
        title="Couldn't load your tasks"
        message="Check your connection and try again."
        onRetry={retryLoad}
      />
    )
  }
  if (loadStatuses.includes('loading')) return <LoadingPage />

  const isEmpty = allTasks.length === 0
  const filtering = isFiltering(filters)
  const formProps = {
    labels,
    onCreateLabel: createLabel,
    onDeleteLabel: handleDeleteLabel,
    members,
  }
  const visibleCount = Object.values(visibleByStatus).flat().length

  return (
    <>
      <AppHeader
        details={<BoardSummary summary={summarize(allTasks, today)} />}
        actions={
          <>
            <button type="button" onClick={() => setManagingTeam(true)}>
              Team
            </button>
            <button type="button" className="button-primary" onClick={() => setCreating(true)}>
              New task
            </button>
          </>
        }
      />
      <main>
        {actionError && <ErrorBanner message={actionError} onDismiss={dismissActionError} />}
        {isEmpty ? (
          <EmptyState onCreate={() => setCreating(true)} />
        ) : (
          <FilterBar
            filters={filters}
            labels={labels}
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
            cardContext={{ today, labels, members }}
            onOpenTask={setEditing}
            onMoveTask={moveTask}
          />
        )}
      </main>
      {managingTeam && (
        <TeamDialog
          members={members}
          onCreate={createMember}
          onDelete={deleteMember}
          onClose={() => setManagingTeam(false)}
        />
      )}
      {creating && (
        <Dialog title="New task" onClose={closeForm}>
          <TaskForm
            {...formProps}
            submitLabel="Create task"
            onSubmit={handleCreate}
            onCancel={closeForm}
          />
        </Dialog>
      )}
      {editing && (
        <Dialog title="Edit task" onClose={closeForm}>
          <TaskForm
            {...formProps}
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
