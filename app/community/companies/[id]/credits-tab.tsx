import { TabHeader } from "@/components/record/tab-header"
import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListCredits, getListResourceTypes } from "@/lib/service"
import type {
  CompanyDetailsDto,
  CreditTransactionDto,
  CreditTransactionKind,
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

const CREDIT_KINDS: CreditTransactionKind[] = ["grant", "consumption"]

export async function CreditsTab({
  company,
  searchParams,
}: Readonly<{ company: CompanyDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset } = pageQuery(params)
  const kind = asEnum<CreditTransactionKind>(firstParam(params.status), CREDIT_KINDS)

  const [response, types] = await Promise.all([
    getListCredits({ limit, offset, sort: "DESC", kind, companyId: company.id }).catch(
      (error) => {
        escalateAuthError(error)
        console.warn("Failed to load company credits", error)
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
        <AddCreditButton defaultCompanyId={company.id} defaultCustomerName={company.name} />
      </TabHeader>
      <CreditTable key={kind ?? "all"} framed data={results} totalCount={total} resourceTypeNames={resourceTypeNames} />
    </div>
  )
}
