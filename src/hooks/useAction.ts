import { useCallback, useRef, useState } from 'react'
import { messageFor } from '../lib/errors'

/**
 * Runs one action at a time, such as saving or deleting, and tracks whether
 * it's running and what went wrong. Calls made while one is running do nothing.
 */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // State updates land on the next render, so a ref blocks instant repeats.
  const busyRef = useRef(false)

  const run = useCallback(async (action: () => Promise<void>, fallbackMessage: string) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (cause) {
      console.error(fallbackMessage, cause)
      setError(messageFor(cause, fallbackMessage))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }, [])

  return { busy, error, setError, run }
}
