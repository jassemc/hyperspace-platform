import { currentRole } from "@/lib/auth/role"
import { loadCount, loadPage } from "@/lib/load-page"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListInvoices } from "@/lib/service"
import type { InvoiceDto } from "@/lib/service/HsService"
import { INVOICE_STATUS_TABS, invoiceTab, type InvoiceTab } from "./invoice-status"
import { InvoiceTable } from "./invoice-table"

export async function InvoiceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const { tab, filter } = invoiceTab(firstParam(params.status))

  // The API's own totals are for admins only, so each tab is counted by its list.
  const count = (value?: InvoiceTab) =>
    value === tab
      ? undefined
      : loadCount("invoice count", getListInvoices({ kind: "invoice", limit: 1, offset: 0, sort: "DESC", q, ...invoiceTab(value).filter }))

  const [role, { results, total }, allCount, ...counted] = await Promise.all([
    currentRole(),
    loadPage<InvoiceDto>("invoices", getListInvoices({ kind: "invoice", limit, offset, sort: "DESC", q, ...filter })),
    count(),
    ...INVOICE_STATUS_TABS.map(({ value }) => count(value)),
  ])
  const shown = results ? total : undefined

  return (
    <InvoiceTable
      data={results}
      totalCount={total}
      counts={Object.fromEntries(INVOICE_STATUS_TABS.map(({ value }, index) => [value, value === tab ? shown : counted[index]]))}
      allCount={tab ? allCount : shown}
      role={role}
    />
  )
}
