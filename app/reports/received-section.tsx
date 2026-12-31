import Link from "next/link"
import { formatSum, formatTtc } from "@/lib/format"
import type { ReceivedMonthDto } from "@/lib/service/HsService"
import { hasBars } from "./bar-math"
import { TrendChart } from "./bars"
import { receivedFigures } from "./figures"
import { sumReceived } from "./money"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"

const amounts = (row: ReceivedMonthDto) => [
  row.cash,
  row.card,
  row.check,
  row.virement,
  row.refundedTtc,
  row.receivedTtc,
  row.withheldTtc,
]

export async function ReceivedSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, daily } = period
  const months = await receivedFigures(range.from, range.to)
  const moved = months && (months.some((row) => amounts(row).some(Boolean)) ? months : [])
  const rows = moved && trendRows(moved, period, ({ receivedTtc }) => [receivedTtc])
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Received"
      link={{ href: `/billing/payments?${new URLSearchParams({ ...range })}`, label: "Payments" }}
      figure={months && formatTtc(sumReceived(months))}
      chart={rows && hasBars(rows) && <TrendChart legend={["Received TTC"]} rows={rows} />}
      table={{
        headers: [stepHeader(period), "Cash", "Card", "Check", "Transfer", "Refunded", "Received TTC", "Withheld"],
        rows: moved?.map((row) => [
          <Link
            key="month"
            href={daily ? `/billing/payments?from=${row.month}&to=${row.month}` : `/billing/payments?month=${row.month}`}
            prefetch={false}
            className="underline underline-offset-3"
          >
            {longLabel(row.month)}
          </Link>,
          ...amounts(row).map(formatSum),
        ]),
        emptyMessage: "Nothing received in this period.",
      }}
    />
  )
}
