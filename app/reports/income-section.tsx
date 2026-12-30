import { formatSum } from "@/lib/format"
import { StackedBars } from "./bars"
import { incomeFigures } from "./figures"
import { recurringNow, recurringShare } from "./money"
import { lastSixMonths, monthYear } from "./report-range"
import { reportToday } from "./report-today"
import { SummaryTable } from "./summary-table"

export async function IncomeSection() {
  const { range, current, label } = lastSixMonths(await reportToday())
  const income = await incomeFigures(range.from, range.to)
  const months = income && (income.months.some(({ recurringHt, oneOffHt }) => recurringHt || oneOffHt) ? income.months : [])

  return (
    <SummaryTable
      title="Recurring and one-off income"
      subtitle="Charges by the month they were made, without deposits. A plan fee given back counts against one-off. A month with more given back than charged shows no one-off bar."
      figure={income && recurringNow(income.recurringNowHt, income.activeRecurring)}
      emptyMessage="No income in the last six months."
      headers={["Month", "Recurring HT", "One-off HT", "Total HT", "Recurring share"]}
      chart={
        months && (
          <StackedBars
            legend={["Recurring HT", "One-off HT"]}
            rows={months.map(({ month, recurringHt, oneOffHt }) => ({
              label: monthYear(month),
              parts: [recurringHt, oneOffHt],
              unfinished: month === current,
            }))}
          />
        )
      }
      rows={months?.map(({ month, recurringHt, oneOffHt }) => [
        label(month),
        formatSum(recurringHt),
        formatSum(oneOffHt),
        formatSum(recurringHt + oneOffHt),
        recurringShare(recurringHt, oneOffHt),
      ])}
    />
  )
}
