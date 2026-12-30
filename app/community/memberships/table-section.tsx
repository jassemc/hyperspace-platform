import { loadPage } from "@/lib/load-page"
import { getListMemberships } from "@/lib/service"
import type { MembershipDto, MembershipStatus } from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { MembershipTable } from "./membership-table"
import { MEMBERSHIP_STATUS_VALUES } from "./membership-status"
import { membershipStats, membershipStatsArgs } from "./stats"

export async function MembershipTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset } = pageQuery(params)
  const { q, planId, renewalDue } = membershipStatsArgs(params)
  const status = asEnum<MembershipStatus>(firstParam(params.status), MEMBERSHIP_STATUS_VALUES)

  const [{ results, total }, stats, planOptionsStats] = await Promise.all([
    loadPage<MembershipDto>(
      "memberships",
      getListMemberships({ limit, offset, sort: "DESC", q, status, planId, renewalDue: renewalDue === "true" || undefined, dayPass: false }),
    ),
    membershipStats(q, planId, undefined, undefined, renewalDue, "false"),
    // A second, unfiltered-by-plan call: once a plan is picked, `stats.byPlan`
    // above collapses to that one plan, which would make the select forget
    // every other option. When planId is undefined this lands on the same
    // cache entry as the call above, so it costs nothing extra.
    membershipStats(q, undefined, undefined, undefined, renewalDue, "false"),
  ])

  return (
    <MembershipTable
      data={results}
      totalCount={total}
      stats={stats}
      planOptions={planOptionsStats?.byPlan}
      activePlanId={planId}
      renewalDue={renewalDue}
    />
  )
}
