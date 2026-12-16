import type { PaletteColor, TaskPriority, TaskStatus } from '../lib/constants'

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

export type LabelRow = {
  id: string
  user_id: string
  name: string
  color: PaletteColor
  created_at: string
}

export type LabelInsert = Pick<LabelRow, 'name' | 'color'>

export type LabelUpdate = Partial<LabelInsert>

export type TaskLabelRow = {
  task_id: string
  label_id: string
  user_id: string
  created_at: string
}

export type TaskLabelInsert = Pick<TaskLabelRow, 'task_id' | 'label_id'>

export type TeamMemberRow = {
  id: string
  user_id: string
  name: string
  color: PaletteColor
  created_at: string
}

export type TeamMemberInsert = Pick<TeamMemberRow, 'name' | 'color'>

export type TeamMemberUpdate = Partial<TeamMemberInsert>

export type TaskAssigneeRow = {
  task_id: string
  member_id: string
  user_id: string
  created_at: string
}

export type TaskAssigneeInsert = Pick<TaskAssigneeRow, 'task_id' | 'member_id'>

export type CommentRow = {
  id: string
  task_id: string
  user_id: string
  body: string
  created_at: string
}

/** The database only accepts these two: the author and time can't be chosen. */
export type CommentInsert = Pick<CommentRow, 'task_id' | 'body'>

export type EditedField = 'title' | 'description' | 'priority' | 'due_date'

/** Each event type has its own details. Only database triggers write these. */
type ActivityEvent =
  | { event_type: 'created'; details: { status?: TaskStatus } }
  | { event_type: 'status_changed'; details: { from: TaskStatus; to: TaskStatus } }
  | { event_type: 'edited'; details: { fields: EditedField[] } }
  | { event_type: 'assigned' | 'unassigned'; details: { member_name: string } }

export type ActivityRow = ActivityEvent & {
  id: number
  task_id: string
  user_id: string
  created_at: string
}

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
      labels: {
        Row: LabelRow
        Insert: LabelInsert
        Update: LabelUpdate
        Relationships: []
      }
      task_labels: {
        Row: TaskLabelRow
        Insert: TaskLabelInsert
        Update: Empty
        // Lets supabase-js type a query that loads tasks with their labels.
        Relationships: [
          {
            foreignKeyName: 'task_labels_task_fkey'
            columns: ['task_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id', 'user_id']
          },
          {
            foreignKeyName: 'task_labels_label_fkey'
            columns: ['label_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'labels'
            referencedColumns: ['id', 'user_id']
          },
        ]
      }
      team_members: {
        Row: TeamMemberRow
        Insert: TeamMemberInsert
        Update: TeamMemberUpdate
        Relationships: []
      }
      task_assignees: {
        Row: TaskAssigneeRow
        Insert: TaskAssigneeInsert
        Update: Empty
        Relationships: [
          {
            foreignKeyName: 'task_assignees_task_fkey'
            columns: ['task_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id', 'user_id']
          },
          {
            foreignKeyName: 'task_assignees_member_fkey'
            columns: ['member_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'team_members'
            referencedColumns: ['id', 'user_id']
          },
        ]
      }
      comments: {
        Row: CommentRow
        Insert: CommentInsert
        Update: Empty
        Relationships: [
          {
            foreignKeyName: 'comments_task_fkey'
            columns: ['task_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id', 'user_id']
          },
        ]
      }
      task_activity: {
        Row: ActivityRow
        Insert: Empty
        Update: Empty
        Relationships: [
          {
            foreignKeyName: 'task_activity_task_fkey'
            columns: ['task_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id', 'user_id']
          },
        ]
      }
    }
    Views: Empty
    Functions: Empty
  }
}
