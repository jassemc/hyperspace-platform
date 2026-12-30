import { PassTable } from "@/app/community/passes/pass-table"
import { PASS_STATUS_TABS } from "@/app/community/passes/pass-words"
import { SellPassButton } from "@/app/community/passes/sell-pass-button"
import { TabHeader } from "@/components/record/tab-header"
import { loadPage } from "@/lib/load-page"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListMemberships, getMembershipStats } from "@/lib/service"
import type { MemberDetailsDto, MembershipDto, MembershipStatsDto } from "@/lib/service/HsService"

export async function PassesTab({
  member,
  searchParams,
}: Readonly<{ member: MemberDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset } = pageQuery(params)
  const status = asEnum(firstParam(params.status), PASS_STATUS_TABS.map(({ value }) => value))
  const theirs = { memberId: member.id, dayPass: true }

  const [{ results, total }, stats] = await Promise.all([
    loadPage<MembershipDto>("day passes", getListMemberships({ ...theirs, limit, offset, sort: "DESC", status })),
    getMembershipStats(theirs).catch(() => null),
  ])

  return (
    <div className="w-full">
      <TabHeader title="Day passes">
        <SellPassButton main defaultMemberId={member.id} defaultMemberName={member.fullName} />
      </TabHeader>
      <PassTable data={results} totalCount={total} stats={stats as MembershipStatsDto | null} onePerson />
    </div>
  )
}
