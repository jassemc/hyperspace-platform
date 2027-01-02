import { currentRole } from "@/lib/auth/role"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { countOf } from "@/lib/list-counts"
import { loadPage } from "@/lib/load-page"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getInvoiceCounts, getListInvoices } from "@/lib/service"
import type { InvoiceDto, ListCountsDto } from "@/lib/service/HsService"
import { INVOICE_STATUS_TABS, invoiceTab } from "./invoice-status"
import { InvoiceTable } from "./invoice-table"

export async function InvoiceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const { filter } = invoiceTab(firstParam(params.status))

  const [role, { results, total }, counts] = await Promise.all([
    currentRole(),
    loadPage<InvoiceDto>("invoices", getListInvoices({ kind: "invoice", limit, offset, sort: "DESC", q, ...filter })),
    loadOrNull("invoice counts", getInvoiceCounts({ kind: "invoice", q }) as Promise<ListCountsDto>),
  ])

  return (
    <InvoiceTable
      data={results}
      totalCount={total}
      counts={Object.fromEntries(INVOICE_STATUS_TABS.map(({ value }) => [value, countOf(counts, value)]))}
      allCount={counts?.total}
      role={role}
    />
  )
}
