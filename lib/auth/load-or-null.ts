import { notFound } from "next/navigation"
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

/** The API's answers for an id that names nothing: unknown, or not an id at all. */
const NO_SUCH_RECORD = [400, 404, 422]

/**
 * The record a page is about: the not-found page when it does not exist, null
 * when it could not be loaded, so an outage never reads as a deleted record.
 */
export async function loadRecord<T>(what: string, load: Promise<T>): Promise<T | null> {
  return loadOrNull(
    what,
    load.catch((error) => {
      if (NO_SUCH_RECORD.includes(error?.status)) return undefined
      throw error
    }),
  ).then((record) => (record === undefined ? notFound() : record))
}
