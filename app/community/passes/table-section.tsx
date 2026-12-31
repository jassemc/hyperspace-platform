import { loadPage } from "@/lib/load-page"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListMemberships } from "@/lib/service"
import type { MembershipDto } from "@/lib/service/HsService"
import { membershipStats } from "../memberships/stats"
import { passDays } from "./pass-days"
import { PassTable } from "./pass-table"
import { PASS_STATUS_TABS } from "./pass-words"

export async function PassTableSection({ searchParams }: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const status = asEnum(firstParam(params.status), PASS_STATUS_TABS.map(({ value }) => value))
  const days = passDays(params)

  const [{ results, total }, stats] = await Promise.all([
    loadPage<MembershipDto>("day passes", getListMemberships({ limit, offset, sort: "DESC", q, status, dayPass: true, ...days })),
    membershipStats(q, undefined, undefined, undefined, undefined, "true", days?.from, days?.to),
  ])

  return <PassTable data={results} totalCount={total} stats={stats} days={days} />
}
