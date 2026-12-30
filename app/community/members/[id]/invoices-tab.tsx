import { escalateAuthError } from "@/lib/auth/api-auth"
import { currentRole } from "@/lib/auth/role"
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
import { invoiceCounts } from "@/components/record/tab-counts"
import { invoiceTab } from "@/app/billing/invoices/invoice-status"
import { TabHeader } from "@/components/record/tab-header"
import { EmployerNote } from "./employer-note"

export async function InvoicesTab({
  member,
  searchParams,
}: Readonly<{ member: MemberDetailsDto; searchParams?: SearchParamsInput }>) {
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
      memberId: member.id,
    })
    ;({ results, total } = pageResult<InvoiceDto>(response))
  } catch (error) {
    escalateAuthError(error)
    console.warn("Failed to load member invoices", error)
  }

  return (
    <div className="w-full">
      <TabHeader title="Invoices" search="Find an invoice number">
        <AddInvoiceButton defaultMemberId={member.id} defaultCustomerName={member.fullName} />
      </TabHeader>
      <EmployerNote company={member.company} what="Invoices" tab="invoices" />
      <InvoiceTable
        data={results}
        totalCount={total}
        hideCustomer
        counts={q ? undefined : invoiceCounts(member.invoices)}
        allCount={q ? undefined : member.invoices.total}
        role={role}
      />
    </div>
  )
}
