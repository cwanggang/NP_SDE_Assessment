import { useCallback } from 'react'
import { getSupabase } from '../lib/supabase'
import type { ActivityRow } from '../types/database'
import type { Task } from '../types/task'
import { useLoad } from './useLoad'

const NO_ACTIVITY: ActivityRow[] = []

/**
 * Loads one task's history, newest first. Pass the task as last saved: each
 * save makes a new object, which loads the history again in the background.
 */
export function useActivity(task: Task) {
  const fetchActivity = useCallback(async () => {
    const { data, error } = await getSupabase()
      .from('task_activity')
      .select('*')
      .eq('task_id', task.id)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
    if (error) throw error
    return data
  }, [task])

  const { data: activity, status, reload } = useLoad(fetchActivity, NO_ACTIVITY)
  return { activity, status, reload }
}
