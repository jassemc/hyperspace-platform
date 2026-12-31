import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatAmount, formatDayLabel } from "@/lib/format"
import { getAnalyticsOccupancy } from "@/lib/service"
import { addUp } from "./add-up"
import { percent } from "./figures-text"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { monthsIn, type DateRange } from "./report-range"
import { reportToday } from "./report-today"
import { daysCounted, NO_CHECKINS, occupancyByMonth, spaceRange } from "./space"

export async function OccupancySection({ period }: Readonly<{ period: ReportPeriod }>) {
  const range = spaceRange(period, await reportToday())
  const months = range && (await monthsOver(range))
  const visited = months?.some(({ checkins, mostAtOnce }) => checkins > 0 || mostAtOnce > 0) ? months : []
  const checkins = months && addUp(months.map((month) => month.checkins))
  const label = monthLabel(period)

  return (
    <ReportCard
      title="People in the space"
      subtitle={`Every check-in ${daysCounted(period)}, whatever people came for. The busiest day had the most people there at once.`}
      wide
      figure={checkins === null ? null : `${formatAmount(checkins)} ${checkins === 1 ? "check-in" : "check-ins"}`}
      table={{
        headers: ["Month", "Check-ins", "Busiest day", "Most at once", "Share of hot desks"],
        rows: range && !months ? null : visited.map((row) => [
          label(row.month),
          formatAmount(row.checkins),
          row.busiestDay ? formatDayLabel(row.busiestDay, "UTC") : "–",
          String(row.mostAtOnce),
          row.share === null ? "–" : percent(row.share),
        ]),
        emptyMessage: NO_CHECKINS,
      }}
    />
  )
}

/** The API's days are UTC ones, and so are the two ends asked for. */
async function monthsOver(range: DateRange) {
  const days = await loadOrNull(
    "occupancy",
    getAnalyticsOccupancy({ from: `${range.from}T00:00:00Z`, to: `${range.to}T23:59:59Z`, granularity: "day" }),
  )
  return days && occupancyByMonth(days, monthsIn(range))
}
