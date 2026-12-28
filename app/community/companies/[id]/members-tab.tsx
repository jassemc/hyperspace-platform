import { MEMBER_STATUS_VALUES } from "@/app/community/members/member-status"
import { memberStats, memberStatsArgs } from "@/app/community/members/stats"
import { TabHeader } from "@/components/record/tab-header"
import { loadPage } from "@/lib/load-page"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListMembers } from "@/lib/service"
import type { MemberDto, MemberStatus } from "@/lib/service/HsService"
import { AttachMemberButton } from "./attach-member-button"
import { CompanyMembersTable } from "./company-members-table"

export async function MembersTab({
  companyId,
  searchParams,
}: Readonly<{
  companyId: string
  searchParams?: SearchParamsInput
}>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset } = pageQuery(params)
  const { q, createdFrom, createdTo } = memberStatsArgs(params)
  const status = asEnum<MemberStatus>(firstParam(params.status), MEMBER_STATUS_VALUES)

  const [{ results, total }, stats] = await Promise.all([
    loadPage<MemberDto>(
      "company members",
      getListMembers({ limit, offset, sort: "DESC", companyId, q, status, createdFrom, createdTo }),
    ),
    memberStats(q, companyId, createdFrom, createdTo),
  ])

  return (
    <div className="w-full">
      <TabHeader title="Members" search="Find a member">
        <AttachMemberButton companyId={companyId} />
      </TabHeader>
      <CompanyMembersTable
        companyId={companyId}
        data={results}
        totalCount={total}
        stats={stats}
        activeStatus={status}
        activeCreatedFrom={createdFrom}
        activeCreatedTo={createdTo}
      />
    </div>
  )
}
