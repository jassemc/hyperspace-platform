import { getMembershipStats } from "@/lib/service"
import type { MembershipStatsDto } from "@/lib/service/HsService"
import { firstParam, pageQuery } from "@/lib/search-params"
import { cachedStats } from "@/lib/cached-stats"

/**
 * The list's tabs and Reports both want these counts. Memoised per
 * request, so asking twice costs one request — but only
 * because the signature is positional primitives, not an options object.
 * React's cache() keys primitive arguments by value (a Map, SameValueZero)
 * and object/function arguments by reference (a WeakMap). Two call sites
 * that each build their own `{ q, planId, ... }` literal would produce
 * two distinct object references and therefore two cache misses, even with
 * identical contents — so this stays positional on purpose. Resist folding
 * it back into an options object; it would silently double the request.
 */
export const membershipStats = cachedStats(
  "stats:memberships",
  (
    params,
    q: string | undefined,
    planId: string | undefined,
    companyId: string | undefined,
    forCompanyId: string | undefined,
    renewalDue: string | undefined,
    /** "true" counts day passes only, "false" leaves them out. */
    dayPass?: string,
    /** The first days to count, both included. */
    from?: string,
    to?: string,
  ) =>
    getMembershipStats(
      { q, planId, companyId, forCompanyId, renewalDue: renewalDue === "true" || undefined, dayPass: dayPass === undefined ? undefined : dayPass === "true", from, to },
      params
    ) as Promise<MembershipStatsDto>
)

/**
 * What the list's search and filters narrow the counts by.
 */
export function membershipStatsArgs(params: Record<string, string | string[] | undefined>) {
  const { q } = pageQuery(params)
  const planId = firstParam(params.planId) || undefined
  const renewalDue = firstParam(params.renewalDue) === "true" ? "true" : undefined
  return { q, planId, renewalDue }
}

export { membershipTotals } from "./totals"
