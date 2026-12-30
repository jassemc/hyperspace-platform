import { TabHeader } from "@/components/record/tab-header"
import { escalateAuthError } from "@/lib/auth/api-auth"
import { currentRole } from "@/lib/auth/role"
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
import { invoiceCounts } from "@/components/record/tab-counts"
import { invoiceTab } from "@/app/billing/invoices/invoice-status"

export async function InvoicesTab({
  company,
  searchParams,
}: Readonly<{ company: CompanyDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const { filter } = invoiceTab(firstParam(params.status))
  const role = await currentRole()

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
      <TabHeader title="Invoices" search="Find an invoice number">
        <AddInvoiceButton defaultCompanyId={company.id} defaultCustomerName={company.name} />
      </TabHeader>
      <InvoiceTable
        data={results}
        totalCount={total}
        hideCustomer
        counts={q ? undefined : invoiceCounts(company.invoices)}
        allCount={q ? undefined : company.invoices.total}
        role={role}
      />
    </div>
  )
}
