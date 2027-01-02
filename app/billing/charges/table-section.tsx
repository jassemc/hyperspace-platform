import { loadOrNull } from "@/lib/auth/load-or-null"
import { countOf } from "@/lib/list-counts"
import { loadPage } from "@/lib/load-page"
import { formatEnumLabel } from "@/lib/format"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getChargeCounts, getListCharges } from "@/lib/service"
import type { ChargeDto, ListCountsDto } from "@/lib/service/HsService"
import { CHARGE_KINDS } from "./charge-meta"
import { ChargeTable } from "./charge-table"

export async function ChargeTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const kind = asEnum(firstParam(params.kind), CHARGE_KINDS)
  const toInvoice = firstParam(params.status) === "uninvoiced"

  // `?code=LAUNCH20`: every row a campaign produced or reduced (#55).
  const filters = { q, kind, discountCode: firstParam(params.code) || undefined }

  const [{ results, total }, counts] = await Promise.all([
    loadPage<ChargeDto>("charges", getListCharges({ ...filters, uninvoiced: toInvoice || undefined, limit, offset, sort: "DESC" })),
    loadOrNull("charge counts", getChargeCounts(filters) as Promise<ListCountsDto>),
  ])

  return (
    <ChargeTable
      data={results}
      totalCount={total}
      counts={{ total: counts?.total, uninvoiced: countOf(counts, "uninvoiced") }}
      filters={[
        {
          key: "kind",
          label: "Kind",
          value: kind,
          options: CHARGE_KINDS.map((value) => ({ value, label: formatEnumLabel(value) })),
        },
      ]}
    />
  )
}
