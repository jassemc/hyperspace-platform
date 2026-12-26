import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListInvoices } from "@/lib/service"
import type { InvoiceDto, MemberDetailsDto } from "@/lib/service/HsService"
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
  member,
  searchParams,
}: Readonly<{ member: MemberDetailsDto; searchParams?: SearchParamsInput }>) {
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
      memberId: member.id,
    })
    ;({ results, total } = pageResult<InvoiceDto>(response))
  } catch (error) {
    escalateAuthError(error)
    console.warn("Failed to load member invoices", error)
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between px-4 pb-2">
        <div>
          <h2 className="text-lg font-semibold">Invoices</h2>
          <p className="text-sm text-muted-foreground">
            Addressed to {member.fullName} personally. Company invoices live on the company page.
          </p>
        </div>
        <AddInvoiceButton defaultMemberId={member.id} defaultCustomerName={member.fullName} />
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
