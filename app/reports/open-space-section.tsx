import { occupancyFigures, openSpaceFigures } from "./figures"
import { HourGrid } from "./hour-grid"
import { ReportCard } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { reportToday } from "./report-today"
import { allSeatsTaken, anyoneThere, daysCounted, NO_CHECKINS, NONE_IN_OPENING_HOURS, spaceRange } from "./space"

export async function OpenSpaceSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const range = spaceRange(period, await reportToday())
  const space = range && (await openSpaceFigures(range.from, range.to))
  // The averages are rounded: a few visits over a long period can all read 0.
  const visited = space?.busiestWeekday ? space : null
  // The grid only knows the opening hours: the days, which the card of people shows too, tell if anybody came at all.
  const days = range && space && !visited ? await occupancyFigures(range.from, range.to) : []
  const emptyMessage = !days || anyoneThere(days) ? NONE_IN_OPENING_HOURS : NO_CHECKINS
  const shaded = visited && visited.seats > 0 ? " The darker the blue, the closer to all seats taken." : ""

  return (
    <ReportCard
      title="Open space by weekday and hour"
      subtitle={`People there on average, ${daysCounted(period)}.${shaded}`}
      wide
      // The grid is the table: this one only holds the message that takes its place.
      table={visited ? undefined : { headers: [], rows: range && !space ? null : [], emptyMessage }}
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
