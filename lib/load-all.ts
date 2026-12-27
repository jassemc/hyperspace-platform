import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"

/** Every row of a short list, so searching covers all of it. Null when it could not be loaded, which must not read as none. */
export function loadAll<T>(
  what: string,
  load: (page: { limit: number; offset: number; sort: "ASC" }) => Promise<unknown>,
): Promise<T[] | null> {
  return loadOrNull(what, allPages<T>((page) => load({ ...page, sort: "ASC" })))
}
