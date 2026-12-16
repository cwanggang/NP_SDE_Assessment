import { isAuthApiError } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { getSupabase } from '../lib/supabase'

export type SessionState =
  | { status: 'loading' }
  | { status: 'ready'; userId: string }
  | { status: 'error'; message: string }

/** Auth errors that mean the saved guest no longer exists on the server. */
const SESSION_GONE_CODES = ['user_not_found', 'session_not_found', 'refresh_token_not_found']

function isSessionGone(error: unknown): boolean {
  return isAuthApiError(error) && SESSION_GONE_CODES.includes(error.code ?? '')
}

async function restoreGuest(): Promise<string | null> {
  const { auth } = getSupabase()

  const { data, error } = await auth.getSession()
  if (error && !isSessionGone(error)) throw error
  if (!data.session) return null

  // getSession only reads local storage, so confirm the user still exists.
  const { data: userData, error: userError } = await auth.getUser()
  if (userData.user) return userData.user.id

  // Anything else (such as being offline) must not replace the guest:
  // a new sign-in would cut the user off from their existing board.
  if (!isSessionGone(userError)) throw userError

  await auth.signOut({ scope: 'local' })
  return null
}

async function signInGuest(): Promise<string> {
  const { data, error } = await getSupabase().auth.signInAnonymously()
  if (error) throw error
  if (!data.user) throw new Error('Sign-in returned no user.')
  return data.user.id
}

let pending: Promise<string> | null = null

/**
 * Restores the saved guest or creates one. Concurrent callers share a single
 * attempt, because StrictMode runs effects twice in development and two
 * attempts would create two guests.
 */
function ensureGuest(): Promise<string> {
  pending ??= restoreGuest()
    .then((userId) => userId ?? signInGuest())
    .finally(() => {
      pending = null
    })
  return pending
}

function describeError(error: unknown): string {
  if (isAuthApiError(error)) {
    if (error.code === 'anonymous_provider_disabled') {
      return 'Guest sign-in is turned off for this Supabase project.'
    }
    if (error.status === 429) {
      return 'Too many new guests from this network. Please try again later.'
    }
  }
  if (error instanceof Error && error.message.startsWith('Supabase is not configured')) {
    return error.message
  }
  return "Couldn't start your session. Check your connection and try again."
}

export function useSession() {
  const [state, setState] = useState<SessionState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    ensureGuest().then(
      (userId) => {
        if (active) setState({ status: 'ready', userId })
      },
      (error: unknown) => {
        console.error('Guest session failed:', error)
        if (active) setState({ status: 'error', message: describeError(error) })
      },
    )

    return () => {
      active = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }, [])

  return { session: state, retry }
}
