import { loadPage } from "@/lib/load-page"
import { getListMembers } from "@/lib/service"
import type { MemberDto, MemberStatus } from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { MemberTable } from "./member-table"
import { MEMBER_STATUS_VALUES } from "./member-status"
import { memberStats, memberStatsArgs } from "./stats"

export async function MemberTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset } = pageQuery(params)
  const { q, createdFrom, createdTo } = memberStatsArgs(params)
  const status = asEnum<MemberStatus>(firstParam(params.status), MEMBER_STATUS_VALUES)

  const [{ results, total }, stats] = await Promise.all([
    loadPage<MemberDto>(
      "members",
      getListMembers({ limit, offset, sort: "DESC", q, status, createdFrom, createdTo }),
    ),
    memberStats(q, undefined, createdFrom, createdTo),
  ])

  return (
    <MemberTable
      data={results}
      totalCount={total}
      stats={stats}
      activeStatus={status}
      activeCreatedFrom={createdFrom}
      activeCreatedTo={createdTo}
    />
  )
}
