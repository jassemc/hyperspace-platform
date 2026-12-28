import { loadCount, loadPage } from "@/lib/load-page"
import { formatEnumLabel } from "@/lib/format"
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
  const kind = asEnum(firstParam(params.kind), CHARGE_KINDS)
  const toInvoice = firstParam(params.status) === "uninvoiced"

  // `?code=LAUNCH20`: every row a campaign produced or reduced (#55).
  const filters = { q, kind, discountCode: firstParam(params.code) || undefined, sort: "DESC" as const }
  const only = (uninvoiced: boolean) => ({ uninvoiced: uninvoiced || undefined })

  const [{ results, total }, otherTab] = await Promise.all([
    loadPage<ChargeDto>("charges", getListCharges({ ...filters, ...only(toInvoice), limit, offset })),
    loadCount("charge count", getListCharges({ ...filters, ...only(!toInvoice), limit: 1, offset: 0 })),
  ])
  const thisTab = results ? total : undefined

  return (
    <ChargeTable
      data={results}
      totalCount={total}
      counts={toInvoice ? { total: otherTab, uninvoiced: thisTab } : { total: thisTab, uninvoiced: otherTab }}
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
