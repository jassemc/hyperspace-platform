import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatSum } from "@/lib/format"
import { getAnalyticsExpenses } from "@/lib/service"
import { PairedBars, RowBars } from "./bars"
import { runningCostFigures } from "./figures"
import { lastSixMonths, monthsIn, monthYear } from "./report-range"
import { reportToday } from "./report-today"
import { byCategory } from "./running-costs"
import { SummaryTable } from "./summary-table"

/** What came in against what running the space cost, and where that went. */
export async function RunningCostsSection() {
  const { range, current, label } = lastSixMonths(await reportToday())
  const names = monthsIn(range)
  const [costs, expenses] = await Promise.all([
    runningCostFigures(range.from, range.to),
    loadOrNull("expenses by category", getAnalyticsExpenses(range)),
  ])
  const months =
    costs &&
    names.map((month) => {
      const { receivedTtc = 0, spent = 0 } = costs.find((row) => row.month === month) ?? {}
      return { month, received: receivedTtc, spent }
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
              rows={months.map(({ month, received, spent }) => ({
                label: monthYear(month),
                first: received,
                second: spent,
                unfinished: month === current,
              }))}
            />
          )
        }
        rows={months?.map(({ month, received, spent }) => [
          label(month),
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
