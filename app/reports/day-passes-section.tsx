import Link from "next/link"
import { passesHref } from "@/app/community/passes/pass-days"
import { formatDayLabel, formatHt, formatSum } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { hasBars } from "./bar-math"
import { MonthBars } from "./bars"
import { dayPassFigures } from "./figures"
import { sumPasses } from "./people"
import { ReportCard } from "./report-card"
import { daysOf, monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"

export async function DayPassesSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, current } = period
  const months = (await dayPassFigures(range.from, range.to))?.months
  const busy = months && (months.some(({ sold }) => sold > 0) ? months : [])
  const total = months && sumPasses(months)
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Day passes"
      subtitle="By the day the pass is for. Passes cancelled before their day are not counted."
      link={{ href: passesHref(range), label: "Day passes" }}
      figure={total && `${total.sold} sold`}
      figureNote={total && `${total.paid} paid, income ${formatHt(total.incomeHt)}`}
      chart={
        busy &&
        hasBars(busy.map(({ sold }) => ({ parts: [sold] }))) && (
          <MonthBars
            unit="count"
            legend="Sold"
            rows={busy.map(({ month, sold }) => ({
              label: label(month),
              longLabel: longLabel(month),
              value: sold,
              unfinished: month === current,
            }))}
          />
        )
      }
      table={{
        headers: ["Month", "Sold", "Paid", "Income HT"],
        rows: busy?.map(({ month, sold, paid, incomeHt }) => [
          <Link key="month" href={passesHref(daysOf(month, period))} prefetch={false} className="underline underline-offset-3">
            {longLabel(month)}
          </Link>,
          String(sold),
          String(paid),
          formatSum(incomeHt),
        ]),
        emptyMessage: "No day passes in this period.",
      }}
    />
  )
}

/** The last 30 days up to today: the period is only there to share the answer with the other card. */
export async function RegularBuyersSection({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const [figures, timeZone] = await Promise.all([dayPassFigures(range.from, range.to), primaryTimeZone()])

  return (
    <ReportCard
      title="Regular day pass buyers"
      subtitle="Now. Three or more in the last 30 days and no membership today. At most 20 people are listed."
      table={{
        headers: ["Person", "Bought in 30 days", "Paid HT", "Last visit"],
        rows: figures?.regulars.map(({ memberId, memberName, bought, paidHt, lastCheckinAt }) => [
          <Link
            key="person"
            href={`/community/members/${memberId}`}
            prefetch={false}
            className="underline underline-offset-3"
          >
            {memberName}
          </Link>,
          String(bought),
          formatSum(paidHt),
          lastCheckinAt ? formatDayLabel(lastCheckinAt, timeZone) : "Never",
        ]),
        emptyMessage: "Nobody bought three day passes in the last 30 days.",
      }}
    />
  )
}
