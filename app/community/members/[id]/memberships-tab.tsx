import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListMemberships, getMembershipStats } from "@/lib/service"
import type {
  MemberDetailsDto,
  MembershipDto,
  MembershipStatsDto,
  MembershipStatus,
} from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { MembershipTable } from "@/app/community/memberships/membership-table"
import { AddMembershipButton } from "@/app/community/memberships/add-membership-button"
import { MEMBERSHIP_STATUS_VALUES } from "@/app/community/memberships/membership-status"
import { TabHeader } from "@/components/record/tab-header"
import { EmployerNote } from "./employer-note"

/** Direct holdings only (spec §0): `memberId`, never the employer's roster. */
export async function MembershipsTab({
  member,
  searchParams,
}: Readonly<{ member: MemberDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const status = asEnum<MembershipStatus>(firstParam(params.status), MEMBERSHIP_STATUS_VALUES)

  const [response, stats] = await Promise.all([
    getListMemberships({ limit, offset, sort: "DESC", q, status, memberId: member.id, dayPass: false }).catch(
      (error) => {
        escalateAuthError(error)
        console.warn("Failed to load member memberships", error)
        return null
      }
    ),
    getMembershipStats({ memberId: member.id, q, dayPass: false }).catch(() => null),
  ])
  const { results, total } = response
    ? pageResult<MembershipDto>(response)
    : { results: null, total: 0 }

  return (
    <div className="w-full">
      <TabHeader title="Memberships" search="Find a membership">
        <AddMembershipButton defaultMemberId={member.id} defaultCustomerName={member.fullName} />
      </TabHeader>
      <EmployerNote company={member.company} what="Memberships" tab="memberships" />
      <MembershipTable
        data={results}
        totalCount={total}
        stats={stats as MembershipStatsDto | null}
        hideCustomer
        showPlanFilter={false}
        defaultMemberId={member.id}
      />
    </div>
  )
}
