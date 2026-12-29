import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatSum } from "@/lib/format"
import { getAnalyticsExpenses, getAnalyticsRunningCosts } from "@/lib/service"
import type { ExpenseBreakdownDto, RunningCostsMonthDto } from "@/lib/service/HsService"
import { PairedBars, RowBars } from "./bars"
import { monthsIn, monthYear, wholeMonths } from "./report-range"
import { byCategory } from "./running-costs"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

/** What came in against what running the space cost, and where that went. */
export async function RunningCostsSection() {
  const range = wholeMonths(businessToday(), MONTHS)
  const names = monthsIn(range)
  // Documented as one row, but both answer with a series.
  const [costs, expenses] = await Promise.all([
    loadOrNull("running costs", getAnalyticsRunningCosts(range) as Promise<unknown> as Promise<RunningCostsMonthDto[]>),
    loadOrNull("expenses by category", getAnalyticsExpenses(range) as Promise<unknown> as Promise<ExpenseBreakdownDto[]>),
  ])
  const months =
    costs &&
    names.map((month) => {
      const { receivedTtc = 0, spent = 0 } = costs.find((row) => row.month === month) ?? {}
      return { month, received: receivedTtc, spent, unfinished: month === names.at(-1) }
    })
  const categories = expenses && byCategory(expenses, names)

  return (
    <div className="space-y-10">
      <SummaryTable
        title="Received and spent by month"
        subtitle="Running costs only. Salaries and taxes are not recorded here, so this is not profit."
        emptyMessage="Nothing received or spent in the last six months."
        headers={["Month", "Received", "Spent", "Left over"]}
        chart={
          months && (
            <PairedBars
              legend={["Received", "Spent"]}
              rows={months.map(({ month, received, spent, unfinished }) => ({
                label: monthYear(month),
                first: received,
                second: spent,
                unfinished,
              }))}
            />
          )
        }
        rows={months?.map(({ month, received, spent, unfinished }) => [
          unfinished ? `${monthYear(month)}, so far` : monthYear(month),
          formatSum(received),
          formatSum(spent),
          formatSum(received - spent),
        ])}
      />
      <SummaryTable
        title="Where the money goes"
        subtitle="Expenses by category. The last six months."
        emptyMessage="No expenses in the last six months."
        headers={["Category", ...names.map(monthYear), "Total"]}
        chart={categories && <RowBars rows={categories.map(({ id, name, total }) => ({ id, label: name, value: total }))} />}
        rows={categories?.map(({ name, perMonth, total }) => [name, ...perMonth.map(formatSum), formatSum(total)])}
      />
    </div>
  )
}
