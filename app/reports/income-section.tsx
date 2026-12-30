import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatSum } from "@/lib/format"
import { getAnalyticsIncome } from "@/lib/service"
import type { IncomeDto } from "@/lib/service/HsService"
import { StackedBars } from "./bars"
import { recurringNow, recurringShare } from "./money"
import { monthYear, wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

export async function IncomeSection() {
  const range = wholeMonths(businessToday(), MONTHS)
  const current = range.to.slice(0, 7)
  const income = await loadOrNull("recurring and one-off income", getAnalyticsIncome(range) as Promise<IncomeDto>)
  const months = income && (income.months.some(({ recurringHt, oneOffHt }) => recurringHt || oneOffHt) ? income.months : [])

  return (
    <SummaryTable
      title="Recurring and one-off income"
      subtitle="Charges by the month they were made, without deposits. A plan fee given back counts against one-off."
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
        month === current ? `${monthYear(month)}, so far` : monthYear(month),
        formatSum(recurringHt),
        formatSum(oneOffHt),
        formatSum(recurringHt + oneOffHt),
        recurringShare(recurringHt, oneOffHt),
      ])}
    />
  )
}
