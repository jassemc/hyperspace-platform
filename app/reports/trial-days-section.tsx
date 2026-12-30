import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatCalendarDate } from "@/lib/format"
import { getAnalyticsTrialDays } from "@/lib/service"
import type { TrialDaysDto } from "@/lib/service/HsService"
import { PairedBars } from "./bars"
import { monthYear, wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

export async function TrialDaysSection() {
  const range = wholeMonths(businessToday(), MONTHS)
  const current = range.to.slice(0, 7)
  const trials = await loadOrNull("trial days", getAnalyticsTrialDays(range) as Promise<TrialDaysDto>)
  const months =
    trials && (trials.months.some(({ requested, came, repeats }) => requested || came || repeats) ? trials.months : [])
  const linked = trials?.linkedSince
    ? ` Requests are linked to their trial day since ${formatCalendarDate(trials.linkedSince)}.`
    : ""

  return (
    <SummaryTable
      title="Trial days"
      subtitle={`Counted when staff choose Trial day at check-in. A trial checked in as Visitor is missed.${linked}`}
      emptyMessage="Nobody asked for a trial day or came on one in the last six months."
      headers={[
        "Month",
        "Asked on the website",
        "Of those came",
        "Came on a trial day",
        "Bought within 30 days",
        "Took a membership",
        "Second trial days",
      ]}
      chart={
        months && (
          <PairedBars
            unit="count"
            legend={["Came on a trial day", "Bought within 30 days"]}
            rows={months.map(({ month, came, bought }) => ({
              label: monthYear(month),
              first: came,
              second: bought,
              unfinished: month === current,
            }))}
          />
        )
      }
      rows={months?.map((row) => [
        row.stillCounting ? `${monthYear(row.month)}, still counting` : monthYear(row.month),
        String(row.requested),
        String(row.requestedCame),
        String(row.came),
        String(row.bought),
        String(row.tookMembership),
        String(row.repeats),
      ])}
    />
  )
}
