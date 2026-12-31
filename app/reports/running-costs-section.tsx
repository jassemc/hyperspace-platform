import { formatSum } from "@/lib/format"
import { addUp } from "./add-up"
import { hasBars } from "./bar-math"
import { PairedBars, RowBars } from "./bars"
import { expenseFigures, runningCostFigures } from "./figures"
import { shareText } from "./figures-text"
import { ReportCard } from "./report-card"
import { duringPeriod, monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"
import { byCategory, sumSpent } from "./running-costs"

const expensesLink = ({ range }: ReportPeriod) => ({
  href: `/billing/expenses?${new URLSearchParams({ ...range })}`,
  label: "Expenses",
})

export async function CostsByMonthSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, months, current } = period
  const costs = await runningCostFigures(range.from, range.to)
  const moved = costs?.some(({ receivedTtc, spent }) => receivedTtc || spent)
  const rows =
    costs &&
    (moved ? months : []).map((month) => {
      const { receivedTtc = 0, spent = 0 } = costs.find((row) => row.month === month) ?? {}
      return { month, received: receivedTtc, spent }
    })
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Received and spent by month"
      subtitle="Running costs only. Salaries and taxes are not recorded here, so what is left over still has to pay them."
      wide
      link={expensesLink(period)}
      figure={costs && formatSum(sumSpent(costs))}
      figureNote={costs ? `spent ${duringPeriod(period)}` : undefined}
      chart={
        rows &&
        hasBars(rows.map(({ received, spent }) => ({ parts: [received, spent] }))) && (
          <PairedBars
            legend={["Received", "Spent"]}
            rows={rows.map(({ month, received, spent }) => ({
              label: label(month),
              longLabel: longLabel(month),
              first: received,
              second: spent,
              unfinished: month === current,
            }))}
          />
        )
      }
      table={{
        headers: ["Month", "Received", "Spent", "Left over"],
        rows: rows?.map(({ month, received, spent }) => [
          longLabel(month),
          formatSum(received),
          formatSum(spent),
          formatSum(received - spent),
        ]),
        emptyMessage: "Nothing received or spent in this period.",
      }}
    />
  )
}

export async function CostsByCategorySection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, months } = period
  const expenses = await expenseFigures(range.from, range.to)
  const categories = expenses && byCategory(expenses, months)
  const largest = categories?.[0]
  const share = largest && shareText(largest.total, addUp(categories.map(({ total }) => total)))

  return (
    <ReportCard
      title="Where the money goes"
      subtitle="Expenses by category."
      wide
      link={expensesLink(period)}
      // Not the amount spent: the card above has it, from another answer.
      figure={largest?.name}
      figureNote={largest && `the largest, ${share} of what was spent ${duringPeriod(period)}`}
      chart={
        categories &&
        categories.length > 0 && <RowBars rows={categories.map(({ id, name, total }) => ({ id, label: name, value: total }))} />
      }
      table={{
        headers: ["Category", ...months.map(monthLabel(period)), "Total"],
        rows: categories?.map(({ name, perMonth, total }) => [name, ...perMonth.map(formatSum), formatSum(total)]),
        emptyMessage: "No expenses in this period.",
      }}
    />
  )
}
