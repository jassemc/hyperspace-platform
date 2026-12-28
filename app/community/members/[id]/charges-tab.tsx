import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListCharges } from "@/lib/service"
import type { ChargeDto, ChargeKind, MemberDetailsDto } from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { ChargeTable } from "@/app/billing/charges/charge-table"
import { AddChargeButton } from "@/app/billing/charges/add-charge-button"
import { CHARGE_KINDS } from "@/app/billing/charges/charge-meta"
import { TabHeader } from "@/components/record/tab-header"
import { EmployerNote } from "./employer-note"

export async function ChargesTab({
  member,
  searchParams,
}: Readonly<{ member: MemberDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)

  let results: ChargeDto[] | null = null
  let total = 0
  try {
    const response = await getListCharges({
      limit,
      offset,
      sort: "DESC",
      q,
      memberId: member.id,
      kind: asEnum<ChargeKind>(firstParam(params.kind), CHARGE_KINDS),
      uninvoiced: firstParam(params.status) === "uninvoiced" || undefined,
      discountCode: firstParam(params.code) || undefined,
    })
    ;({ results, total } = pageResult<ChargeDto>(response))
  } catch (error) {
    escalateAuthError(error)
    console.warn("Failed to load member charges", error)
  }

  return (
    <div className="w-full">
      <TabHeader title="Charges" search="Find a charge">
        <AddChargeButton defaultMemberId={member.id} defaultCustomerName={member.fullName} />
      </TabHeader>
      <EmployerNote company={member.company} what="Charges" tab="charges" />
      <ChargeTable
        key={firstParam(params.status) ?? "all"}
        data={results}
        totalCount={total}
        hideCustomer
        framed
        counts={q ? undefined : member.charges}
      />
    </div>
  )
}
