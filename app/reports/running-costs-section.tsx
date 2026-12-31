import { formatSum } from "@/lib/format"
import type { RunningCostsMonthDto } from "@/lib/service/HsService"
import { addUp } from "./add-up"
import { hasBars } from "./bar-math"
import { SplitList, TrendChart } from "./bars"
import { expenseFigures, runningCostFigures } from "./figures"
import { changeFrom } from "./overview"
import { ChartAndTable, ReportCard, StatCards, StatSection } from "./report-card"
import { comparedWith, monthLabel, periodBefore, type ReportPeriod } from "./report-period"
import { byCategory, sumSpent } from "./running-costs"
import { stepHeader, trendRows } from "./trend-rows"

const expensesLink = ({ range }: ReportPeriod) => ({
  href: `/billing/expenses?${new URLSearchParams({ ...range })}`,
  label: "Expenses",
})

const sumReceivedTtc = (rows: RunningCostsMonthDto[]) => addUp(rows.map(({ receivedTtc }) => receivedTtc))

/** What came in, what running the space cost, and what that leaves, in one chart. */
export async function IncomeAndCostsSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, steps } = period
  const earlier = periodBefore(period)
  const [costs, costsBefore] = await Promise.all([
    runningCostFigures(range.from, range.to),
    runningCostFigures(earlier.range.from, earlier.range.to),
  ])
  const moved = costs?.some(({ receivedTtc, spent }) => receivedTtc || spent)
  // The answer leaves out the steps with neither.
  const rows =
    costs &&
    (moved ? steps : []).map((month) => {
      const { receivedTtc: received = 0, spent = 0 } = costs.find((row) => row.month === month) ?? {}
      return { month, received, spent, left: addUp([received, -spent]) }
    })
  // Day by day, what is left only says something once it adds up: it ends on the figure of the card.
  const leftSoFar = rows?.reduce<number[]>((sums, { left }) => [...sums, addUp([sums.at(-1) ?? 0, left])], [])
  const remains = period.daily ? "Left over so far" : "Left over"
  const trend =
    rows &&
    trendRows(rows, period, ({ month, received, spent, left }) => [
      received,
      spent,
      period.daily ? (leftSoFar?.[steps.indexOf(month)] ?? 0) : left,
    ])
  const received = costs && sumReceivedTtc(costs)
  const spent = costs && sumSpent(costs)
  const receivedChange = changeFrom(costsBefore && sumReceivedTtc(costsBefore), received)
  const spentChange = changeFrom(costsBefore && sumSpent(costsBefore), spent)
  const longLabel = monthLabel(period)

  return (
    <StatSection
      title="Income and costs"
      subtitle={(receivedChange ?? spentChange) === undefined ? undefined : `Compared with ${comparedWith(earlier)}.`}
      link={expensesLink(period)}
    >
      {rows && received !== null && spent !== null && (
        // Each small chart has the colour of its part in the chart below.
        <StatCards
          figures={[
            {
              label: "Received",
              value: formatSum(received),
              change: receivedChange,
              spark: moved ? { kind: "bars", values: rows.map((row) => row.received) } : undefined,
              sparkClassName: "text-series-1",
            },
            {
              label: "Costs",
              value: formatSum(spent),
              change: spentChange,
              spark: moved ? { kind: "bars", values: rows.map((row) => row.spent) } : undefined,
              sparkClassName: "text-series-2",
            },
            {
              label: "Left over",
              value: formatSum(addUp([received, -spent])),
              note: "before salaries and taxes",
              spark: moved ? { kind: "line", values: (period.daily ? leftSoFar : rows.map(({ left }) => left)) ?? [] } : undefined,
              sparkClassName: "text-foreground",
            },
          ]}
        />
      )}
      <div className="rounded-xl border px-4 pt-4 pb-1.5 md:mt-4 md:px-5">
        <ChartAndTable
          chart={trend && hasBars(trend) && <TrendChart flow legend={["Received", "Costs", remains]} rows={trend} />}
          headers={[stepHeader(period), "Received", "Costs", "Left over"]}
          rows={rows?.map(({ month, received, spent, left }) => [longLabel(month), formatSum(received), formatSum(spent), formatSum(left)])}
          emptyMessage="Nothing received or spent in this period."
        />
      </div>
    </StatSection>
  )
}

export async function CostsByCategorySection({ period, wide = false }: Readonly<{ period: ReportPeriod; wide?: boolean }>) {
  const { range, months, daily } = period
  const expenses = await expenseFigures(range.from, range.to)
  const categories = expenses && byCategory(expenses, months)

  return (
    <ReportCard
      title="Where the money goes"
      wide={wide}
      link={expensesLink(period)}
      chart={categories && <SplitList rows={categories.map(({ id, name, total }) => ({ id, label: name, value: total }))} />}
      table={{
        // The list already has the totals: the table adds what each month cost, on the wide card.
        headers: daily || !wide ? [] : ["Category", ...months.map(monthLabel(period)), "Total"],
        rows: categories?.map(({ name, perMonth, total }) => [name, ...perMonth.map(formatSum), formatSum(total)]),
        emptyMessage: "No expenses in this period.",
      }}
    />
  )
}
