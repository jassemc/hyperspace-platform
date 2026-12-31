import { hasBars } from "./bar-math"
import { TrendChart } from "./bars"
import { movementFigures } from "./figures"
import { signed } from "./figures-text"
import { sumMovement } from "./people"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"

export async function MovementSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range } = period
  const months = await movementFigures(range.from, range.to)
  const moved =
    months && (months.some(({ started, ended, activeAtEnd }) => started || ended || activeAtEnd) ? months : [])
  const total = months && sumMovement(months)
  const rows = moved && trendRows(moved, period, ({ started, ended, activeAtEnd }) => [started, ended, activeAtEnd])
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Memberships started and ended"
      link={{ href: "/community/memberships", label: "Memberships" }}
      figure={total && signed(total.net)}
      figureNote={total ? `${total.started} started, ${total.ended} ended` : undefined}
      chart={rows && hasBars(rows) && <TrendChart flow unit="count" legend={["Started", "Ended", "Active"]} rows={rows} />}
      table={{
        headers: [stepHeader(period), "Started", "Ended", "Net", "Active at the end"],
        rows: moved?.map(({ month, started, ended, activeAtEnd }) => [
          longLabel(month),
          String(started),
          String(ended),
          signed(started - ended),
          String(activeAtEnd),
        ]),
        emptyMessage: "No memberships in this period.",
      }}
    />
  )
}
