import { getMemberStats } from "@/lib/service"
import type { MemberStatsDto } from "@/lib/service/HsService"
import { firstParam, pageQuery } from "@/lib/search-params"
import { cachedStats } from "@/lib/cached-stats"

/**
 * The list's tabs and Reports both want these counts. Memoised per
 * request, so asking twice costs one request — but only
 * because the signature is positional primitives, not an options object.
 * React's cache() keys primitive arguments by value (a Map, SameValueZero)
 * and object/function arguments by reference (a WeakMap). Two call sites
 * that each build their own `{ q, companyId, ... }` literal would produce
 * two distinct object references and therefore two cache misses, even with
 * identical contents — so this stays positional on purpose. Resist folding
 * it back into an options object; it would silently double the request.
 */
export const memberStats = cachedStats(
  "stats:members",
  (
    params,
    q: string | undefined,
    companyId: string | undefined,
    createdFrom: string | undefined,
    createdTo: string | undefined
  ) =>
    getMemberStats(
      { q, companyId, createdFrom, createdTo },
      params
    ) as Promise<MemberStatsDto>
)

/**
 * What the list's search and filters narrow the counts by.
 *
 * The created bounds are ISO instants, not day strings: the client
 * converts the picked day into the pair in the reader's own zone, since a
 * member has no location of their own.
 */
export function memberStatsArgs(params: Record<string, string | string[] | undefined>) {
  const { q } = pageQuery(params)
  const createdFrom = firstParam(params.createdFrom) || undefined
  const createdTo = firstParam(params.createdTo) || undefined
  return { q, createdFrom, createdTo }
}

export { memberTotals } from "./totals"
