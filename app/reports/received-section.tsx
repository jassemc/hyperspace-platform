import Link from "next/link"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatSum } from "@/lib/format"
import { getAnalyticsReceived } from "@/lib/service"
import type { ReceivedMonthDto } from "@/lib/service/HsService"
import { MonthBars } from "./bars"
import { lastSixMonths, monthYear } from "./report-range"
import { reportToday } from "./report-today"
import { SummaryTable } from "./summary-table"

const amounts = (row: ReceivedMonthDto) => [
  row.cash,
  row.card,
  row.check,
  row.virement,
  row.refundedTtc,
  row.receivedTtc,
  row.withheldTtc,
]

export async function ReceivedSection() {
  const { range, current, label } = lastSixMonths(await reportToday())
  const months = await loadOrNull("money received by month", getAnalyticsReceived(range))
  const moved = months && (months.some((row) => amounts(row).some(Boolean)) ? months : [])

  return (
    <SummaryTable
      title="Received by month"
      subtitle="Money that arrived, by the day it was paid, less what was given back. Each way of paying is shown before refunds. Tax withheld by clients is shown apart."
      emptyMessage="Nothing received in the last six months."
      headers={["Month", "Cash", "Card", "Check", "Transfer", "Refunded", "Received TTC", "Withheld"]}
      chart={
        moved && (
          <MonthBars
            legend="Received TTC"
            rows={moved.map(({ month, receivedTtc }) => ({
              label: monthYear(month),
              value: receivedTtc,
              unfinished: month === current,
            }))}
          />
        )
      }
      rows={moved?.map((row) => [
        <Link
          key="month"
          href={`/billing/payments?month=${row.month}`}
          prefetch={false}
          className="underline underline-offset-3"
        >
          {label(row.month)}
        </Link>,
        ...amounts(row).map(formatSum),
      ])}
    />
  )
}
