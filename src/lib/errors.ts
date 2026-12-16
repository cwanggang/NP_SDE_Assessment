/** An error whose message is written for the user and safe to show as is. */
export class UserError extends Error {}

/** The message to show for a failed action. */
export function messageFor(error: unknown, fallback: string): string {
  return error instanceof UserError ? error.message : fallback
}

/** Whether the database rejected a row because an equivalent one exists. */
export function isDuplicateError(error: { code?: string } | null): boolean {
  return error?.code === '23505'
}
