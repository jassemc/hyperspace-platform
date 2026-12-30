"use client"

import { useRouter } from "next/navigation"
import { DataTable } from "@/components/data-table"
import type { StaffRole } from "@/lib/auth/staff-role"
import type { InvoiceDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"
import { INVOICE_STATUS_TABS, type InvoiceTab } from "./invoice-status"

interface InvoiceTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: InvoiceDto[] | null
  totalCount?: number
  /** Member page: every row is theirs. */
  hideCustomer?: boolean
  /** For the status buttons, when known. */
  counts?: Partial<Record<InvoiceTab, number>>
  allCount?: number
  /** Who is looking: only an administrator is offered Void. */
  role: StaffRole | null
}

export function InvoiceTable({
  data,
  totalCount,
  hideCustomer = false,
  counts,
  allCount,
  role,
}: Readonly<InvoiceTableProps>) {
  const router = useRouter()
  const columns = createColumns({ hideCustomer, role })

  return (
    <DataTable
      columns={columns}
      data={data}
      totalCount={totalCount}
      showStatusTabs={true}
      statusTabOptions={INVOICE_STATUS_TABS.map((option) => ({ ...option, count: counts?.[option.value] }))}
      statusAllCount={allCount}
      serverSearch
      searchElsewhere
      stacked
      framed
      onRowClick={({ id }) => router.push(`/billing/invoices/${id}`)}
    />
  )
}
