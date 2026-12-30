import { LOAD_FAILED, SectionTitle } from "@/app/today/section"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { getAnalyticsOpenSpace } from "@/lib/service"
import type { OpenSpaceDto } from "@/lib/service/HsService"
import { HourGrid } from "./hour-grid"
import { allSeatsTaken } from "./space"

export async function OpenSpaceSection() {
  const space = await loadOrNull("the open space by hour", getAnalyticsOpenSpace({ weeks: 4 }) as Promise<OpenSpaceDto>)
  const visited = space?.days.some(({ average }) => average.some((people) => people > 0)) ?? false

  return (
    <section className="px-4">
      <div className="mb-3">
        <SectionTitle>Open space by weekday and hour</SectionTitle>
        <p className="text-muted-foreground">
          People there on average, over the last four weeks up to yesterday.
          {visited && space && space.seats > 0 && " The darker the blue, the closer to all seats taken."}
        </p>
      </div>
      {space ? <Figures space={space} visited={visited} /> : <p className="text-destructive">{LOAD_FAILED}</p>}
    </section>
  )
}

function Figures({ space, visited }: Readonly<{ space: OpenSpaceDto; visited: boolean }>) {
  const { hours, days, seats, seatsSoldToday } = space
  return (
    <>
      {visited ? (
        <HourGrid hours={hours} days={days} seats={seats} />
      ) : (
        <p className="rounded-md border p-2 text-sm text-muted-foreground">No check-ins in the last four weeks.</p>
      )}
      <div className="space-y-1 pt-3">
        <p>{allSeatsTaken(space)}</p>
        {seats > 0 && (
          <p>{`Seats sold today: ${seatsSoldToday} of ${seats}, held by memberships with daily access.`}</p>
        )}
        <p className="text-muted-foreground">Everyone checked in during an hour counts, whatever they came for.</p>
      </div>
    </>
  )
}
