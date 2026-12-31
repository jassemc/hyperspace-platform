import { formatHt, formatSum } from "@/lib/format"
import { hasBars } from "./bar-math"
import { TrendChart } from "./bars"
import { incomeFigures } from "./figures"
import { recurringShare, sumIncome } from "./money"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"

export async function IncomeSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range } = period
  const income = await incomeFigures(range.from, range.to)
  const months = income && (income.months.some(({ recurringHt, oneOffHt }) => recurringHt || oneOffHt) ? income.months : [])
  const total = months && sumIncome(months)
  const longLabel = monthLabel(period)
  const rows = months && trendRows(months, period, ({ recurringHt, oneOffHt }) => [recurringHt, oneOffHt])

  return (
    <ReportCard
      title="Recurring and one-off income"
      figure={total && formatHt(total.totalHt)}
      figureNote={total && (total.recurringHt > 0 || total.oneOffHt > 0) ? `${recurringShare(total.recurringHt, total.oneOffHt)} recurring` : undefined}
      chart={rows && hasBars(rows) && <TrendChart stacked legend={["Recurring HT", "One-off HT"]} rows={rows} />}
      table={{
        headers: [stepHeader(period), "Recurring HT", "One-off HT", "Total HT", "Recurring share"],
        rows: months?.map(({ month, recurringHt, oneOffHt }) => [
          longLabel(month),
          formatSum(recurringHt),
          formatSum(oneOffHt),
          formatSum(recurringHt + oneOffHt),
          recurringShare(recurringHt, oneOffHt),
        ]),
        emptyMessage: "No income in this period.",
      }}
    />
  )
}
