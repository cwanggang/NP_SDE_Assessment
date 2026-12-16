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
