import { formatAmount, formatDayLabel } from "@/lib/format"
import { addUp } from "./add-up"
import { hasBars } from "./bar-math"
import { TrendChart } from "./bars"
import { occupancyFigures } from "./figures"
import { percent } from "./figures-text"
import { withoutLocation } from "./no-location"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"
import { daysIn, monthsIn } from "./report-range"
import { reportToday } from "./report-today"
import { anyoneThere, NO_CHECKINS, occupancyBy, spaceRange } from "./space"

export async function OccupancySection({ period }: Readonly<{ period: ReportPeriod }>) {
  const range = spaceRange(period, await reportToday())
  const days = range && (await occupancyFigures(range.from, range.to))
  const months = days && occupancyBy(days, period.daily ? daysIn(range) : monthsIn(range))
  const visited = months && anyoneThere(days) ? months : []
  const checkins = months && addUp(months.map((month) => month.checkins))
  const rows = trendRows(visited, period, ({ checkins, mostAtOnce }) => [checkins, mostAtOnce])
  const label = monthLabel(period)

  const failed = range !== null && !months
  const failure = await withoutLocation(failed)

  return (
    <ReportCard
      title="People in the space"
      wide
      figure={checkins === null ? null : `${formatAmount(checkins)} ${checkins === 1 ? "check-in" : "check-ins"}`}
      chart={hasBars(rows) && <TrendChart unit="count" legend={["Check-ins", "Most at once"]} rows={rows} />}
      table={{
        headers: [stepHeader(period), "Check-ins", ...(period.daily ? [] : ["Busiest day"]), "Most at once", "Share of the hot desks"],
        rows: failed ? null : visited.map((row) => [
          label(row.month),
          formatAmount(row.checkins),
          ...(period.daily ? [] : [row.busiestDay ? formatDayLabel(row.busiestDay, "UTC") : "–"]),
          String(row.mostAtOnce),
          row.share === null ? "–" : percent(row.share),
        ]),
        emptyMessage: NO_CHECKINS,
        failure,
      }}
    />
  )
}
