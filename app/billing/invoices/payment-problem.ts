import { FormError } from "@/lib/action-state"
import { isAuthError } from "@/lib/auth/api-auth"

/** Whether a payment that failed this way could still have been recorded. Only a refusal is certain. */
export function mayBeSaved(error: unknown): boolean {
  // A form error is found before anything is sent.
  if (isAuthError(error) || error instanceof FormError) return false
  const status = (error as { status?: number } | null)?.status
  return status === undefined || status >= 500
}
