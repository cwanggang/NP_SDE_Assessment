/** "Ada Lovelace" is AL, "Mary Jane Watson" is MW, and "Cher" is C. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/)
  const first = words[0] ?? ''
  const last = words.length > 1 ? (words.at(-1) ?? '') : ''
  // Spreading splits by character, so accents and emoji aren't cut in half.
  return `${[...first][0] ?? ''}${[...last][0] ?? ''}`.toUpperCase()
}
