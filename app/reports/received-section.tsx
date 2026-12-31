import Link from "next/link"
import { formatSum, formatTtc } from "@/lib/format"
import type { ReceivedMonthDto } from "@/lib/service/HsService"
import { hasBars } from "./bar-math"
import { MonthBars } from "./bars"
import { receivedFigures } from "./figures"
import { sumReceived } from "./money"
import { ReportCard } from "./report-card"
import { duringPeriod, monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"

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
  const { range, current } = period
  const months = await receivedFigures(range.from, range.to)
  const moved = months && (months.some((row) => amounts(row).some(Boolean)) ? months : [])
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Received"
      subtitle="Each way of paying is shown before refunds."
      link={{ href: `/billing/payments?${new URLSearchParams({ ...range })}`, label: "Payments" }}
      figure={months && formatTtc(sumReceived(months))}
      figureNote={months ? `received ${duringPeriod(period)}, less refunds` : undefined}
      chart={
        moved &&
        hasBars(moved.map(({ receivedTtc }) => ({ parts: [receivedTtc] }))) && (
          <MonthBars
            legend="Received TTC"
            rows={moved.map(({ month, receivedTtc }) => ({
              label: label(month),
              longLabel: longLabel(month),
              value: receivedTtc,
              unfinished: month === current,
            }))}
          />
        )
      }
      table={{
        headers: ["Month", "Cash", "Card", "Check", "Transfer", "Refunded", "Received TTC", "Withheld"],
        rows: moved?.map((row) => [
          <Link
            key="month"
            href={`/billing/payments?month=${row.month}`}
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
