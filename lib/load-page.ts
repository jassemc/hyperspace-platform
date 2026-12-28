import { loadOrNull } from "@/lib/auth/load-or-null"
import { pageResult } from "@/lib/search-params"

/** One page of a list. `results` is null when it could not be loaded, which must not read as none. */
export async function loadPage<T>(
  what: string,
  load: Promise<unknown>,
): Promise<{ results: T[] | null; total: number }> {
  const page = await loadOrNull(what, load)
  return page === null ? { results: null, total: 0 } : pageResult<T>(page)
}

/** How many rows a list has, without the rows; undefined when they could not be counted. Ask with `limit: 1`. */
export async function loadCount(what: string, load: Promise<unknown>): Promise<number | undefined> {
  const page = await loadOrNull(what, load)
  return page === null ? undefined : pageResult(page).total
}

/** Names by id, for rows that carry only the id. Empty when they could not be loaded. */
export async function loadNames(
  what: string,
  load: Promise<unknown>,
): Promise<Record<string, string>> {
  const { results } = await loadPage<{ id: string; name: string }>(what, load)
  return Object.fromEntries((results ?? []).map(({ id, name }) => [id, name]))
}
