import { loadOrNull } from "@/lib/auth/load-or-null"
import { loadPage } from "@/lib/load-page"
import { getListOpportunities } from "@/lib/service"
import type {
  OpportunityDto,
  OpportunityInterest,
  OpportunityStage,
} from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { OpportunityTable } from "./opportunity-table"
import {
  OPPORTUNITY_INTEREST_VALUES,
  OPPORTUNITY_STAGE_VALUES,
} from "./opportunity-meta"
import { opportunityStats } from "./stats"
import { WaitingInBookings } from "./waiting-in-bookings"

export async function OpportunityTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const stage = asEnum<OpportunityStage>(firstParam(params.status), OPPORTUNITY_STAGE_VALUES)
  const interest = asEnum<OpportunityInterest>(
    firstParam(params.interest),
    OPPORTUNITY_INTEREST_VALUES
  )
  const source = firstParam(params.source) || undefined
  // ISO instants, not day strings: an opportunity has no location, so the
  // server has no timezone in which to decide what "a day" means. The
  // client converts the picked day into this pair of instants, in the
  // reader's own zone.
  const createdFrom = firstParam(params.createdFrom)
  const createdTo = firstParam(params.createdTo)

  const filters = { q, interest, source, createdFrom, createdTo }
  const [{ results, total }, stats, everySource, waiting] = await Promise.all([
    loadPage<OpportunityDto>(
      "opportunities",
      getListOpportunities({ limit, offset, sort: "DESC", stage, awaitingBooking: false, ...filters }),
    ),
    // Narrowed like the rows, so the tab counts always describe them.
    opportunityStats(q, interest, createdFrom, createdTo, "listed", source),
    // Without the source: a chosen one would be the only one left to choose.
    // With none chosen this is the same read as the one above.
    opportunityStats(q, interest, createdFrom, createdTo, "listed", undefined),
    // Only new leads wait behind a booking, so the other tabs miss none.
    stage && stage !== "new"
      ? null
      : loadOrNull(
          "requests waiting in Bookings",
          getListOpportunities({ limit: 1, offset: 0, sort: "DESC", awaitingBooking: true, ...filters }),
        ),
  ])

  return (
    <>
      <WaitingInBookings count={waiting ? pageResult(waiting).total : 0} />
      <OpportunityTable
        data={results}
        totalCount={total}
        activeStage={stage}
        activeInterest={interest}
        activeSource={source}
        activeCreatedFrom={createdFrom}
        activeCreatedTo={createdTo}
        stats={stats}
        sources={(everySource?.bySource ?? []).map((entry) => entry.source)}
      />
    </>
  )
}
