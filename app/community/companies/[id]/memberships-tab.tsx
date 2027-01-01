import { TabHeader } from "@/components/record/tab-header"
import { getListMemberships } from "@/lib/service"
import type { CompanyDetailsDto, MembershipDto, MembershipStatus } from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { MEMBERSHIP_STATUS_VALUES } from "@/app/community/memberships/membership-status"
import { membershipStats } from "@/app/community/memberships/stats"
import { MembershipTable } from "@/app/community/memberships/membership-table"
import { AddMembershipButton } from "@/app/community/memberships/add-membership-button"

export async function MembershipsTab({
  company,
  searchParams,
}: Readonly<{
  company: CompanyDetailsDto
  searchParams?: SearchParamsInput
}>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const status = asEnum<MembershipStatus>(firstParam(params.status), MEMBERSHIP_STATUS_VALUES)

  let results: MembershipDto[] | null = null
  let total = 0

  const [response, stats] = await Promise.all([
    getListMemberships({
      limit,
      offset,
      sort: "DESC",
      q,
      status,
      forCompanyId: company.id,
    }).catch((error) => {
      console.warn(`Failed to load memberships for company ${company.id}`, error)
      return null
    }),
    // Positional, and in the same order as the memberships module's other
    // call sites: cache() keys primitives by value, so this must match.
    membershipStats(q, undefined, undefined, company.id, undefined),
  ])

  if (response) {
    ;({ results, total } = pageResult<MembershipDto>(response))
  }

  return (
    <div className="w-full">
      <TabHeader title="Memberships" search="Find a membership">
        <AddMembershipButton defaultCompanyId={company.id} defaultCustomerName={company.name} />
      </TabHeader>
      <MembershipTable
        data={results}
        totalCount={total}
        showPlanFilter={false}
        stats={stats}
      />
    </div>
  )
}
