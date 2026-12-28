"use client"

import { useRouter } from "next/navigation"
import { DataTable } from "@/components/data-table"
import type { InvoiceDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"
import { INVOICE_STATUS_TABS, type InvoiceTab } from "./invoice-status"

interface InvoiceTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: InvoiceDto[] | null
  totalCount?: number
  activeStatus?: InvoiceTab
  /** Member page: every row is theirs. */
  hideCustomer?: boolean
  /** The look of the lists under Operations: a frame, blocks on a phone, rows that open. */
  framed?: boolean
  /** For the status buttons, when known. */
  counts?: Partial<Record<InvoiceTab, number>>
  allCount?: number
}

export function InvoiceTable({
  data,
  totalCount,
  activeStatus,
  hideCustomer = false,
  framed = false,
  counts,
  allCount,
}: Readonly<InvoiceTableProps>) {
  const router = useRouter()
  const columns = createColumns({ hideCustomer, framed })

  return (
    <DataTable
      key={activeStatus ?? "all"}
      columns={columns}
      data={data}
      totalCount={totalCount}
      showStatusTabs={true}
      statusTabOptions={INVOICE_STATUS_TABS.map((option) => ({ ...option, count: counts?.[option.value] }))}
      statusAllCount={allCount}
      searchElsewhere={framed}
      stacked={framed}
      framed={framed}
      onRowClick={framed ? ({ id }) => router.push(`/billing/invoices/${id}`) : undefined}
      serverSearch
      searchPlaceholder={hideCustomer ? "Find an invoice number" : "Find a number or customer"}
    />
  )
}
