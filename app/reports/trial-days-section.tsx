import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatCalendarDate } from "@/lib/format"
import { getAnalyticsTrialDays } from "@/lib/service"
import type { TrialDaysDto } from "@/lib/service/HsService"
import { hasBars } from "./bar-math"
import { PairedBars } from "./bars"
import { ReportCard } from "./report-card"
import { monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"
import { monthYear } from "./report-range"

export async function TrialDaysSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, current } = period
  const trials = await loadOrNull("trial days", getAnalyticsTrialDays(range) as Promise<TrialDaysDto>)
  const months =
    trials && (trials.months.some(({ requested, came, repeats }) => requested || came || repeats) ? trials.months : [])
  const linked = trials?.linkedSince
    ? ` Requests are linked to their trial day since ${formatCalendarDate(trials.linkedSince)}.`
    : ""
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Trial days"
      subtitle={`Counted when staff choose Trial day at check-in. A trial checked in as Visitor is missed.${linked}`}
      chart={
        months &&
        hasBars(months.map(({ came, bought }) => ({ parts: [came, bought] }))) && (
          <PairedBars
            unit="count"
            legend={["Came on a trial day", "Bought within 30 days"]}
            rows={months.map(({ month, came, bought }) => ({
              label: label(month),
              longLabel: longLabel(month),
              first: came,
              second: bought,
              unfinished: month === current,
            }))}
          />
        )
      }
      table={{
        headers: [
          "Month",
          "Asked on the website",
          "Of those came",
          "Came on a trial day",
          "Bought within 30 days",
          "Took a membership",
          "Second trial days",
        ],
        rows: months?.map((row) => [
          row.stillCounting ? `${monthYear(row.month)}, still counting` : monthYear(row.month),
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
