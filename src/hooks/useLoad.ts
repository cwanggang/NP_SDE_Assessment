import { useCallback, useEffect, useState } from 'react'

export type LoadStatus = 'loading' | 'ready' | 'error'

/**
 * Loads data on mount and keeps it in state. It loads again whenever `load` is
 * a new function, so keep the same one between renders. The old data stays
 * visible meanwhile.
 */
export function useLoad<T>(load: () => Promise<T>, initial: T) {
  const [data, setData] = useState(initial)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    load().then(
      (result) => {
        if (!active) return
        setData(result)
        setStatus('ready')
      },
      (error: unknown) => {
        console.error('Loading failed:', error)
        if (active) setStatus('error')
      },
    )

    return () => {
      active = false
    }
  }, [load, attempt])

  const reload = useCallback(() => {
    setStatus('loading')
    setAttempt((current) => current + 1)
  }, [])

  return { data, setData, status, reload }
}
