import Link from "next/link"
import { passesHref } from "@/app/community/passes/pass-days"
import { formatDayLabel, formatHt, formatSum } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { hasBars } from "./bar-math"
import { TrendChart } from "./bars"
import { dayPassFigures } from "./figures"
import { sumPasses } from "./people"
import { ReportCard } from "./report-card"
import { daysOf, monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"

export async function DayPassesSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, daily } = period
  const months = (await dayPassFigures(range.from, range.to))?.months
  const busy = months && (months.some(({ sold }) => sold > 0) ? months : [])
  const total = months && sumPasses(months)
  const rows = busy && trendRows(busy, period, ({ sold }) => [sold])
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Day passes"
      link={{ href: passesHref(range), label: "Day passes" }}
      figure={total && `${total.sold} sold`}
      figureNote={total && `${total.paid} paid, ${formatHt(total.incomeHt)}`}
      chart={rows && hasBars(rows) && <TrendChart unit="count" legend={["Sold"]} rows={rows} />}
      table={{
        headers: [stepHeader(period), "Sold", "Paid", "Income HT"],
        rows: busy?.map(({ month, sold, paid, incomeHt }) => [
          <Link key="month" href={passesHref(daily ? { from: month, to: month } : daysOf(month, period))} prefetch={false} className="underline underline-offset-3">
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
      subtitle="Three or more in the last 30 days, and no membership."
      now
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
