import { useCallback, useMemo } from 'react'
import { isDuplicateError, UserError } from '../lib/errors'
import { getSupabase } from '../lib/supabase'
import type { LabelInsert, LabelRow } from '../types/database'
import { useLoad } from './useLoad'

async function fetchLabels(): Promise<LabelRow[]> {
  const { data, error } = await getSupabase().from('labels').select('*')
  if (error) throw error
  return data
}

const NO_LABELS: LabelRow[] = []

/** Loads and changes the current user's labels. Call only once a session is ready. */
export function useLabels() {
  const { data, setData, status, reload } = useLoad(fetchLabels, NO_LABELS)

  const labels = useMemo(() => [...data].sort((a, b) => a.name.localeCompare(b.name)), [data])

  /** Creates a label and returns it. Rejects if it couldn't be saved. */
  const createLabel = useCallback(
    async (label: LabelInsert): Promise<LabelRow> => {
      const { data: created, error } = await getSupabase()
        .from('labels')
        .insert(label)
        .select()
        .single()
      if (isDuplicateError(error)) {
        throw new UserError(`You already have a label called “${label.name}”.`)
      }
      if (error) throw error

      setData((current) => [...current, created])
      return created
    },
    [setData],
  )

  /** Deletes a label, which also takes it off every task. */
  const deleteLabel = useCallback(
    async (id: string) => {
      const { error } = await getSupabase().from('labels').delete().eq('id', id)
      if (error) throw error
      setData((current) => current.filter((label) => label.id !== id))
    },
    [setData],
  )

  return { labels, status, reload, createLabel, deleteLabel }
}
