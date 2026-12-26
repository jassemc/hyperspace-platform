import { isAuthError } from "@/lib/auth/api-auth"

/** Whether a payment that failed this way could still have been recorded. Only a refusal is certain. */
export function mayBeSaved(error: unknown): boolean {
  if (isAuthError(error)) return false
  const status = (error as { status?: number } | null)?.status
  return status === undefined || status >= 500
}
