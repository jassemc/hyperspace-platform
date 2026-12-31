"use client"

import { useRouter } from "next/navigation"
import { periodText } from "@/app/billing/expenses/expense-values"
import { PeriodButton } from "@/app/billing/expenses/period-button"
import { createColumns } from "@/app/billing/invoices/columns"
import type { DateRange } from "@/app/reports/report-range"
import { DataTable } from "@/components/data-table"
import type { StaffRole } from "@/lib/auth/staff-role"
import type { InvoiceDto } from "@/lib/service/HsService"

export function TicketList({
  tickets,
  count,
  role,
  period,
  today,
}: Readonly<{
  /** Null when they could not be loaded, which must not read as none. */
  tickets: InvoiceDto[] | null
  count: number
  role: StaffRole | null
  /** The days the list covers. */
  period: DateRange
  today: string
}>) {
  const router = useRouter()
  const dates = periodText(period, today)

  return (
    <DataTable
      columns={createColumns({ role, tickets: true })}
      data={tickets}
      totalCount={count}
      serverSearch
      searchPlaceholder="Find a number or person"
      keepParams={["month", "from", "to"]}
      emptyText={dates.includes(" to ") ? `No tickets from ${dates}.` : `No tickets in ${dates}.`}
      tools={<PeriodButton period={period} today={today} />}
      stacked
      framed
      onRowClick={({ id }) => router.push(`/billing/invoices/${id}`)}
    />
  )
}
