import { formatAmount, formatDayLabel } from "@/lib/format"
import { addUp } from "./add-up"
import { occupancyFigures } from "./figures"
import { percent } from "./figures-text"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { monthsIn } from "./report-range"
import { reportToday } from "./report-today"
import { anyoneThere, daysCounted, NO_CHECKINS, occupancyByMonth, spaceRange } from "./space"

export async function OccupancySection({ period }: Readonly<{ period: ReportPeriod }>) {
  const range = spaceRange(period, await reportToday())
  const days = range && (await occupancyFigures(range.from, range.to))
  const months = days && occupancyByMonth(days, monthsIn(range))
  const visited = months && anyoneThere(days) ? months : []
  const checkins = months && addUp(months.map((month) => month.checkins))
  const label = monthLabel(period)

  return (
    <ReportCard
      title="People in the space"
      subtitle={`Every check-in ${daysCounted(period)}, whatever people came for. The busiest day had the most people there at once.`}
      wide
      figure={checkins === null ? null : `${formatAmount(checkins)} ${checkins === 1 ? "check-in" : "check-ins"}`}
      table={{
        headers: ["Month", "Check-ins", "Busiest day", "Most at once", "Share of today's hot desks"],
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
