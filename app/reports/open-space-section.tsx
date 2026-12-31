import { openSpaceFigures } from "./figures"
import { HourGrid } from "./hour-grid"
import { ReportCard } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { reportToday } from "./report-today"
import { allSeatsTaken, daysCounted, NO_CHECKINS, spaceRange } from "./space"

export async function OpenSpaceSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const range = spaceRange(period, await reportToday())
  const space = range && (await openSpaceFigures(range.from, range.to))
  // The averages are rounded: a few visits over a long period can all read 0.
  const visited = space?.busiestWeekday ? space : null
  const shaded = visited && visited.seats > 0 ? " The darker the blue, the closer to all seats taken." : ""

  return (
    <ReportCard
      title="Open space by weekday and hour"
      subtitle={`People there on average, ${daysCounted(period)}.${shaded}`}
      wide
      // The grid is the table: this one only holds the message that takes its place.
      table={visited ? undefined : { headers: [], rows: range && !space ? null : [], emptyMessage: NO_CHECKINS }}
    >
      {visited && (
        <>
          <HourGrid hours={visited.hours} days={visited.days} seats={visited.seats} />
          <div className="space-y-1">
            <p>{allSeatsTaken(visited)}</p>
            <p className="text-muted-foreground">Everyone checked in during an hour counts, whatever they came for.</p>
          </div>
        </>
      )}
    </ReportCard>
  )
}
