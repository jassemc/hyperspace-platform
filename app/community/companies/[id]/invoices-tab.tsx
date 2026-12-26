import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListInvoices } from "@/lib/service"
import type { InvoiceDto, CompanyDetailsDto } from "@/lib/service/HsService"
import {
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { InvoiceTable } from "@/app/billing/invoices/invoice-table"
import { AddInvoiceButton } from "@/app/billing/invoices/add-invoice-button"
import { invoiceTab } from "@/app/billing/invoices/invoice-status"

export async function InvoicesTab({
  company,
  searchParams,
}: Readonly<{ company: CompanyDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const { tab, filter } = invoiceTab(firstParam(params.status))

  let results: InvoiceDto[] | null = null
  let total = 0
  try {
    const response = await getListInvoices({
      limit,
      offset,
      sort: "DESC",
      q,
      ...filter,
      companyId: company.id,
    })
    ;({ results, total } = pageResult<InvoiceDto>(response))
  } catch (error) {
    escalateAuthError(error)
    console.warn("Failed to load company invoices", error)
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between px-4 pb-2">
        <div>
          <h2 className="text-lg font-semibold">Invoices</h2>
          <p className="text-sm text-muted-foreground">
            Addressed to {company.name}. Invoices sent to individual members live on their pages.
          </p>
        </div>
        <AddInvoiceButton defaultCompanyId={company.id} defaultCustomerName={company.name} />
      </div>
      <InvoiceTable
        data={results}
        totalCount={total}
        activeStatus={tab}
        hideCustomer
      />
    </div>
  )
}
