import { useCallback } from 'react'
import { getSupabase } from '../lib/supabase'
import type { CommentRow } from '../types/database'
import { useLoad } from './useLoad'

const NO_COMMENTS: CommentRow[] = []

/** Loads and adds to one task's comments, oldest first. */
export function useComments(taskId: string) {
  const fetchComments = useCallback(async () => {
    const { data, error } = await getSupabase()
      .from('comments')
      .select('*')
      .eq('task_id', taskId)
      .order('created_at')
    if (error) throw error
    return data
  }, [taskId])

  const { data: comments, setData, status, reload } = useLoad(fetchComments, NO_COMMENTS)

  /** Rejects if the comment couldn't be saved. */
  const addComment = useCallback(
    async (body: string) => {
      const { data, error } = await getSupabase()
        .from('comments')
        .insert({ task_id: taskId, body })
        .select()
        .single()
      if (error) throw error
      setData((current) => [...current, data])
    },
    [setData, taskId],
  )

  return { comments, status, reload, addComment }
}
