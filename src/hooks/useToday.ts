import { useEffect, useState } from 'react'
import { toDayString } from '../lib/dates'

/** Today's date as YYYY-MM-DD. Updates when the day changes on an open page. */
export function useToday(): string {
  const [today, setToday] = useState(() => toDayString(new Date()))

  useEffect(() => {
    const refresh = () => setToday(toDayString(new Date()))

    const now = new Date()
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 1000)

    // Timers pause while a computer sleeps, so also check when the tab returns.
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [today])

  return today
}
