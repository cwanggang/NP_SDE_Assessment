import type { TaskPriority, TaskStatus } from '../lib/constants'

/*
 * Handwritten to match supabase/migrations/. Update both together.
 * These are type aliases, not interfaces: supabase-js needs the implicit
 * index signature that only aliases provide.
 */

export type TaskRow = {
  id: string
  user_id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  /** Calendar date as YYYY-MM-DD, with no time or timezone. */
  due_date: string | null
  position: number
  created_at: string
}

/** user_id is left out on purpose: the database fills it in from the session. */
export type TaskInsert = Pick<TaskRow, 'title' | 'position'> &
  Partial<Pick<TaskRow, 'description' | 'status' | 'priority' | 'due_date'>>

export type TaskUpdate = Partial<
  Pick<TaskRow, 'title' | 'description' | 'status' | 'priority' | 'due_date' | 'position'>
>

type Empty = { [key in never]: never }

export type Database = {
  public: {
    Tables: {
      tasks: {
        Row: TaskRow
        Insert: TaskInsert
        Update: TaskUpdate
        Relationships: []
      }
    }
    Views: Empty
    Functions: Empty
  }
}
