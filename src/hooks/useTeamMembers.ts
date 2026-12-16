import { useCallback, useMemo } from 'react'
import { getSupabase } from '../lib/supabase'
import type { TeamMemberInsert, TeamMemberRow } from '../types/database'
import { useLoad } from './useLoad'

async function fetchMembers(): Promise<TeamMemberRow[]> {
  const { data, error } = await getSupabase().from('team_members').select('*')
  if (error) throw error
  return data
}

const NO_MEMBERS: TeamMemberRow[] = []

/** Loads and changes the current user's team. Call only once a session is ready. */
export function useTeamMembers() {
  const { data, setData, status, reload } = useLoad(fetchMembers, NO_MEMBERS)

  const members = useMemo(() => [...data].sort((a, b) => a.name.localeCompare(b.name)), [data])

  /** Adds someone to the team. Rejects if they couldn't be saved. */
  const createMember = useCallback(
    async (member: TeamMemberInsert) => {
      const { data: created, error } = await getSupabase()
        .from('team_members')
        .insert(member)
        .select()
        .single()
      if (error) throw error
      setData((current) => [...current, created])
    },
    [setData],
  )

  /** Removes someone from the team, which also unassigns them from every task. */
  const deleteMember = useCallback(
    async (id: string) => {
      const { error } = await getSupabase().from('team_members').delete().eq('id', id)
      if (error) throw error
      setData((current) => current.filter((member) => member.id !== id))
    },
    [setData],
  )

  return { members, status, reload, createMember, deleteMember }
}
