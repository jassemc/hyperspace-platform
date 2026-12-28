import { getOpportunityStats } from "@/lib/service"
import type {
  OpportunityInterest,
  OpportunityStatsDto,
} from "@/lib/service/HsService"
import { cachedStats } from "@/lib/cached-stats"

/**
 * The list's tabs and Reports both want the pipeline. Memoised per request,
 * so rendering them side by side asks the API once. Always call it with the
 * argument: cache() keys on the argument list, and f() is not f(undefined).
 *
 * Stays positional primitives, not an options object. React's cache() keys
 * primitive arguments by value (a Map, SameValueZero) and object/function
 * arguments by reference (a WeakMap). Two call sites that each build their
 * own `{ q, interest, ... }` literal would produce two distinct object
 * references and therefore two cache misses, even with identical contents —
 * so this stays positional on purpose. Resist folding it back into an
 * options object; it would silently double the request.
 */
export const opportunityStats = cachedStats(
  "stats:opportunities",
  (
    params,
    q: string | undefined,
    interest: OpportunityInterest | undefined,
    createdFrom: string | undefined,
    createdTo: string | undefined,
    /** "listed" counts what the Opportunities page lists; Reports counts every lead. */
    scope: "listed" | undefined,
    source?: string
  ) =>
    getOpportunityStats(
      {
        q,
        interest,
        source,
        createdFrom,
        createdTo,
        awaitingBooking: scope === "listed" ? false : undefined,
      },
      params
    ) as Promise<OpportunityStatsDto>
)
