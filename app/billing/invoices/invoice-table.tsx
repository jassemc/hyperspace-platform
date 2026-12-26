"use client"

import { LOAD_FAILED } from "@/app/today/section"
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
}

export function InvoiceTable({
  data,
  totalCount,
  activeStatus,
  hideCustomer = false,
}: Readonly<InvoiceTableProps>) {
  const columns = createColumns({ hideCustomer })

  if (!data) return <p className="px-4 text-destructive">{LOAD_FAILED}</p>

  return (
    <DataTable
      key={activeStatus ?? "all"}
      columns={columns}
      data={data}
      totalCount={typeof totalCount === "number" ? totalCount : undefined}
      showStatusTabs={true}
      statusTabOptions={INVOICE_STATUS_TABS}
      serverSearch
      searchPlaceholder={hideCustomer ? "Find an invoice number" : "Find a number or customer"}
    />
  )
}
