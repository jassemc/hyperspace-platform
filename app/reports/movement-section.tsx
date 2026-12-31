import { hasBars } from "./bar-math"
import { PairedBars } from "./bars"
import { movementFigures } from "./figures"
import { signed } from "./figures-text"
import { sumMovement } from "./people"
import { ReportCard } from "./report-card"
import { monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"

export async function MovementSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, current } = period
  const months = await movementFigures(range.from, range.to)
  const moved =
    months && (months.some(({ started, ended, activeAtEnd }) => started || ended || activeAtEnd) ? months : [])
  const total = months && sumMovement(months)
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Memberships started and ended"
      subtitle="Every membership, as the Memberships page lists them. Day passes are not counted."
      link={{ href: "/community/memberships", label: "Memberships" }}
      figure={total && signed(total.net)}
      figureNote={total ? `${total.started} started, ${total.ended} ended` : undefined}
      chart={
        moved &&
        hasBars(moved.map(({ started, ended }) => ({ parts: [started, ended] }))) && (
          <PairedBars
            unit="count"
            legend={["Started", "Ended"]}
            rows={moved.map(({ month, started, ended }) => ({
              label: label(month),
              longLabel: longLabel(month),
              first: started,
              second: ended,
              unfinished: month === current,
            }))}
          />
        )
      }
      table={{
        headers: ["Month", "Started", "Ended", "Net", "Active at the end"],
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
