import Link from "next/link"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatDayLabel, formatSum } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getAnalyticsDayPasses } from "@/lib/service"
import type { DayPassFiguresDto, DayPassMonthDto, DayPassRegularDto } from "@/lib/service/HsService"
import { MonthBars } from "./bars"
import { monthYear, wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

export async function DayPassesSection() {
  const range = wholeMonths(businessToday(), MONTHS)
  const [figures, timeZone] = await Promise.all([
    loadOrNull("day passes by month", getAnalyticsDayPasses(range) as Promise<DayPassFiguresDto>),
    primaryTimeZone(),
  ])

  return (
    <div className="space-y-10">
      <ByMonth months={figures?.months} current={range.to.slice(0, 7)} />
      <Regulars people={figures?.regulars} timeZone={timeZone} />
    </div>
  )
}

function ByMonth({ months, current }: Readonly<{ months: DayPassMonthDto[] | undefined; current: string }>) {
  const busy = months && (months.some(({ sold }) => sold > 0) ? months : [])
  return (
    <SummaryTable
      title="Day passes"
      subtitle="By the day the pass is for. Passes cancelled before their day are not counted."
      emptyMessage="No day passes in the last six months."
      headers={["Month", "Sold", "Paid", "Income HT"]}
      chart={
        busy && (
          <MonthBars
            unit="count"
            legend="Sold"
            rows={busy.map(({ month, sold }) => ({
              label: monthYear(month),
              value: sold,
              unfinished: month === current,
            }))}
          />
        )
      }
      rows={busy?.map(({ month, sold, paid, incomeHt }) => [
        <Link key="month" href="/community/passes" prefetch={false} className="underline underline-offset-3">
          {month === current ? `${monthYear(month)}, so far` : monthYear(month)}
        </Link>,
        String(sold),
        String(paid),
        formatSum(incomeHt),
      ])}
    />
  )
}

function Regulars({ people, timeZone }: Readonly<{ people: DayPassRegularDto[] | undefined; timeZone: string }>) {
  return (
    <SummaryTable
      title={people ? `Buying day passes often (${people.length})` : "Buying day passes often"}
      subtitle="Three or more in the last 30 days and no membership today. At most 20 people are listed."
      emptyMessage="Nobody bought three day passes in the last 30 days."
      headers={["Person", "Bought in 30 days", "Paid HT", "Last visit"]}
      rows={people?.map(({ memberId, memberName, bought, paidHt, lastCheckinAt }) => [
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
      ])}
    />
  )
}
