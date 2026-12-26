import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListInvoices } from "@/lib/service"
import type { InvoiceDto } from "@/lib/service/HsService"
import {
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { InvoiceTable } from "./invoice-table"
import { invoiceTab } from "./invoice-status"

export async function InvoiceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const { tab, filter } = invoiceTab(firstParam(params.status))

  let results: InvoiceDto[] | null = null
  let total = 0

  try {
    const response = await getListInvoices({ limit, offset, sort: "DESC", q, ...filter })
    ;({ results, total } = pageResult<InvoiceDto>(response))
  } catch (error) {
    escalateAuthError(error)
    console.warn("Failed to load invoices", error)
  }

  return (
    <InvoiceTable
      data={results}
      totalCount={total}
      activeStatus={tab}
    />
  )
}
