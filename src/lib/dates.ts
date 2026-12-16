const dayFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const dayWithYearFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

/**
 * Parses a YYYY-MM-DD date as local midnight. new Date('2026-12-15') would
 * read it as UTC and show the previous day anywhere west of Greenwich.
 */
export function parseLocalDate(value: string): Date {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Formats as "Dec 15", adding the year only when it isn't the current one. */
export function formatDay(value: string): string {
  const date = parseLocalDate(value)
  const isThisYear = date.getFullYear() === new Date().getFullYear()
  return (isThisYear ? dayFormat : dayWithYearFormat).format(date)
}

/** The local calendar day as YYYY-MM-DD, matching how due dates are stored. */
export function toDayString(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Days from one YYYY-MM-DD date to another. Negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  // Rounded, because a day is 23 or 25 hours long when the clocks change.
  const milliseconds = parseLocalDate(to).getTime() - parseLocalDate(from).getTime()
  return Math.round(milliseconds / (24 * 60 * 60 * 1000))
}

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

/** Formats a timestamp in local time, such as "Dec 15, 2026, 3:42 PM". */
export function formatDateTime(timestamp: string): string {
  return dateTimeFormat.format(new Date(timestamp))
}

const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'always' })

const RELATIVE_UNITS = [
  { unit: 'year', seconds: 365 * 24 * 60 * 60 },
  { unit: 'month', seconds: 30 * 24 * 60 * 60 },
  { unit: 'day', seconds: 24 * 60 * 60 },
  { unit: 'hour', seconds: 60 * 60 },
  { unit: 'minute', seconds: 60 },
] as const

/** Formats a timestamp as "just now", "2 hours ago" or "1 day ago". */
export function formatRelativeTime(timestamp: string, now: Date): string {
  const elapsed = (now.getTime() - new Date(timestamp).getTime()) / 1000
  for (const { unit, seconds } of RELATIVE_UNITS) {
    if (elapsed >= seconds) return relativeFormat.format(-Math.floor(elapsed / seconds), unit)
  }
  // Also covers times slightly ahead, when this device's clock is behind.
  return 'just now'
}
