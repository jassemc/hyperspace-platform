import { loadPage } from "@/lib/load-page"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListCharges } from "@/lib/service"
import type { ChargeDto } from "@/lib/service/HsService"
import { CHARGE_KINDS } from "./charge-meta"
import { ChargeTable } from "./charge-table"

export async function ChargeTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)

  const { results, total } = await loadPage<ChargeDto>(
    "charges",
    getListCharges({
      limit,
      offset,
      sort: "DESC",
      q,
      kind: asEnum(firstParam(params.kind), CHARGE_KINDS),
      // `?uninvoiced=true` narrows to what can still be put on an invoice.
      uninvoiced: firstParam(params.uninvoiced) === "true" ? true : undefined,
      // `?code=LAUNCH20`: every row a campaign produced or reduced (#55).
      discountCode: firstParam(params.code) || undefined,
    }),
  )

  return <ChargeTable data={results} totalCount={total} />
}
