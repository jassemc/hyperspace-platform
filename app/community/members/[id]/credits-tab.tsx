import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListCredits, getListResourceTypes } from "@/lib/service"
import type {
  CreditTransactionDto,
  CreditTransactionKind,
  MemberDetailsDto,
  ResourceTypeDto,
} from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { CreditTable } from "@/app/billing/credits/credit-table"
import { AddCreditButton } from "@/app/billing/credits/add-credit-button"
import { TabHeader } from "@/components/record/tab-header"

const CREDIT_KINDS: CreditTransactionKind[] = ["grant", "consumption"]

/**
 * The ledger's `memberId` means "spendable by this person" — their own
 * memberships plus the employer's pooled ones (spec §0) — so this tab can
 * show rows from a company plan the member draws on.
 */
export async function CreditsTab({
  member,
  searchParams,
}: Readonly<{ member: MemberDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset } = pageQuery(params)
  const kind = asEnum<CreditTransactionKind>(firstParam(params.status), CREDIT_KINDS)

  const [response, types] = await Promise.all([
    getListCredits({ limit, offset, sort: "DESC", kind, memberId: member.id }).catch(
      (error) => {
        escalateAuthError(error)
        console.warn("Failed to load member credits", error)
        return null
      }
    ),
    getListResourceTypes({ limit: 100, offset: 0, sort: "ASC" }).catch(() => null),
  ])
  const { results, total } = response
    ? pageResult<CreditTransactionDto>(response)
    : { results: null, total: 0 }

  const resourceTypeNames: Record<string, string> = {}
  for (const type of (types?.results ?? []) as ResourceTypeDto[]) {
    resourceTypeNames[type.id] = type.name
  }

  return (
    <div className="w-full">
      <TabHeader title="Credits">
        <AddCreditButton defaultMemberId={member.id} defaultCustomerName={member.fullName} />
      </TabHeader>
      <CreditTable key={kind ?? "all"} framed data={results} totalCount={total} resourceTypeNames={resourceTypeNames} />
    </div>
  )
}
