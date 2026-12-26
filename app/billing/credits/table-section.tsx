import { loadNames, loadPage } from "@/lib/load-page"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListCredits, getListResourceTypes } from "@/lib/service"
import type { CreditTransactionDto, CreditTransactionKind } from "@/lib/service/HsService"
import { CreditTable } from "./credit-table"

const CREDIT_KINDS: CreditTransactionKind[] = ["grant", "consumption"]

export async function CreditTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)

  const [{ results, total }, resourceTypeNames] = await Promise.all([
    loadPage<CreditTransactionDto>(
      "credits",
      getListCredits({
        limit,
        offset,
        sort: "DESC",
        q,
        kind: asEnum(firstParam(params.kind), CREDIT_KINDS),
        membershipId: firstParam(params.membershipId),
        memberId: firstParam(params.memberId),
      }),
    ),
    // A credit can be limited to a resource type, which it names by id only.
    loadNames("resource types", getListResourceTypes({ limit: 100, offset: 0, sort: "ASC" })),
  ])

  return <CreditTable data={results} totalCount={total} resourceTypeNames={resourceTypeNames} />
}
