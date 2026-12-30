import { formatHt, formatSum } from "@/lib/format"
import { hasBars } from "./bar-math"
import { StackedBars } from "./bars"
import { incomeFigures } from "./figures"
import { recurringShare, sumIncome } from "./money"
import { ReportCard } from "./report-card"
import { duringPeriod, monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"

export async function IncomeSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, current } = period
  const income = await incomeFigures(range.from, range.to)
  const months = income && (income.months.some(({ recurringHt, oneOffHt }) => recurringHt || oneOffHt) ? income.months : [])
  const total = months && sumIncome(months)
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)
  const bars = months?.map(({ month, recurringHt, oneOffHt }) => ({
    label: label(month),
    longLabel: longLabel(month),
    parts: [recurringHt, oneOffHt],
    unfinished: month === current,
  }))

  return (
    <ReportCard
      title="Recurring and one-off income"
      subtitle="Charges by the month they were made, without deposits. A plan fee given back counts against one-off. A month with more given back than charged shows no one-off bar."
      figure={total && formatHt(total.totalHt)}
      figureNote={total ? chargedNote(total, duringPeriod(period)) : undefined}
      chart={bars && hasBars(bars) && <StackedBars legend={["Recurring HT", "One-off HT"]} rows={bars} />}
      table={{
        headers: ["Month", "Recurring HT", "One-off HT", "Total HT", "Recurring share"],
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

/** Without a share when nothing above zero was charged. */
function chargedNote({ recurringHt, oneOffHt }: ReturnType<typeof sumIncome>, during: string): string {
  const charged = `charged ${during}`
  return recurringHt > 0 || oneOffHt > 0 ? `${charged}, ${recurringShare(recurringHt, oneOffHt)} of it recurring` : charged
}
