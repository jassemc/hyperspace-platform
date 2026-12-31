import { formatPriceHt } from "@/lib/format"
import { hasBars } from "./bar-math"
import { TrendChart } from "./bars"
import { chargesByMonthFigures } from "./figures"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"

export async function RevenueSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, steps } = period
  const buckets = await chargesByMonthFigures(range.from, range.to)
  const charged = buckets?.some(({ chargeCount }) => chargeCount > 0)
  const rows =
    buckets &&
    (charged ? steps : []).map((month) => {
      const { totalHt = 0, totalVat = 0, totalTtc = 0, chargeCount = 0 } = buckets.find(({ bucket }) => bucket === month) ?? {}
      return { month, totalHt, totalVat, totalTtc, chargeCount }
    })
  const trend = rows && trendRows(rows, period, ({ totalHt }) => [totalHt])
  const label = monthLabel(period)

  return (
    <ReportCard
      title="Charges"
      wide
      link={{ href: "/billing/charges", label: "Charges" }}
      chart={trend && hasBars(trend) && <TrendChart legend={["Total HT"]} rows={trend} />}
      table={{
        headers: [stepHeader(period), "Total HT", "VAT", "Total TTC", "Charges"],
        rows: rows?.map(({ month, totalHt, totalVat, totalTtc, chargeCount }) => [
          label(month),
          formatPriceHt(totalHt),
          formatPriceHt(totalVat),
          formatPriceHt(totalTtc),
          String(chargeCount),
        ]),
        emptyMessage: "No charges in this period.",
      }}
    />
  )
}
