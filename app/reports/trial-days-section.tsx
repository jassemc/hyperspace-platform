import { hasBars } from "./bar-math"
import { TrendChart } from "./bars"
import { trialDayFigures } from "./figures"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"

export async function TrialDaysSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const trials = await trialDayFigures(period.range.from, period.range.to)
  const months =
    trials && (trials.months.some(({ requested, came, repeats }) => requested || came || repeats) ? trials.months : [])
  const rows = months && trendRows(months, period, ({ came, bought }) => [came, bought])
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Trial days"
      chart={rows && hasBars(rows) && <TrendChart unit="count" legend={["Came on a trial day", "Bought within 30 days"]} rows={rows} />}
      table={{
        headers: [
          stepHeader(period),
          "Asked on the website",
          "Of those came",
          "Came on a trial day",
          "Bought within 30 days",
          "Took a membership",
          "Second trial days",
        ],
        rows: months?.map((row) => [
          row.stillCounting ? `${longLabel(row.month)}, still counting` : longLabel(row.month),
          String(row.requested),
          String(row.requestedCame),
          String(row.came),
          String(row.bought),
          String(row.tookMembership),
          String(row.repeats),
        ]),
        emptyMessage: "Nobody asked for a trial day or came on one in this period.",
      }}
    />
  )
}
