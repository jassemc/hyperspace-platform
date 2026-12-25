import { escalateAuthError, ForbiddenError } from "@/lib/auth/api-auth"

/**
 * One section's data, or null when it could not be loaded, so the section can
 * say so while the rest of the page renders. A lost session or a role-less
 * account still redirects; a refusal of this one endpoint does not.
 */
export async function loadOrNull<T>(what: string, load: Promise<T>): Promise<T | null> {
  try {
    return await load
  } catch (error) {
    if (!(error instanceof ForbiddenError)) escalateAuthError(error)
    console.warn(`Failed to load ${what}`, error)
    return null
  }
}
