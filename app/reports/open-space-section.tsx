import { occupancyFigures, openSpaceFigures } from "./figures"
import { HourGrid } from "./hour-grid"
import { withoutLocation } from "./no-location"
import { ReportCard } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { reportToday } from "./report-today"
import { allSeatsTaken, anyoneThere, NO_CHECKINS, NONE_IN_OPENING_HOURS, spaceRange } from "./space"

export async function OpenSpaceSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const range = spaceRange(period, await reportToday())
  const space = range && (await openSpaceFigures(range.from, range.to))
  // The averages are rounded: a few visits over a long period can all read 0.
  const visited = space?.busiestWeekday ? space : null
  // The grid only knows the opening hours: the days, which the card of people shows too, tell if anybody came at all.
  const days = range && space && !visited ? await occupancyFigures(range.from, range.to) : []
  const emptyMessage = !days || anyoneThere(days) ? NONE_IN_OPENING_HOURS : NO_CHECKINS

  const failed = range !== null && !space
  const failure = await withoutLocation(failed)

  return (
    <ReportCard
      title="Open space by weekday and hour"
      subtitle="People there on average."
      wide
      // The grid is the table: this one only holds the message that takes its place.
      table={visited ? undefined : { headers: [], rows: failed ? null : [], emptyMessage, failure }}
    >
      {visited && (
        <>
          <HourGrid hours={visited.hours} days={visited.days} seats={visited.seats} />
          <p className="text-sm text-muted-foreground">{allSeatsTaken(visited)}</p>
        </>
      )}
    </ReportCard>
  )
}
