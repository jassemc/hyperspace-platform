import { loadPage } from "@/lib/load-page"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListInvoices } from "@/lib/service"
import type { InvoiceDto } from "@/lib/service/HsService"
import { invoiceTab } from "./invoice-status"
import { InvoiceTable } from "./invoice-table"

export async function InvoiceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const { tab, filter } = invoiceTab(firstParam(params.status))

  const { results, total } = await loadPage<InvoiceDto>(
    "invoices",
    getListInvoices({ limit, offset, sort: "DESC", q, ...filter }),
  )

  return <InvoiceTable data={results} totalCount={total} activeStatus={tab} />
}
