import { Suspense } from "react"
import { buildBoard, orderRequests } from "./board"
import { DayLine } from "./day-line-links"
import { RoomsBoard } from "./rooms-board"
import { loadCalendar, loadDay, loadRequests } from "./today-data"

export async function RoomsToday() {
  const [{ date, timeZone }, calendar, requests] = await Promise.all([loadDay(), loadCalendar(), loadRequests()])

  return (
    <RoomsBoard
      date={date}
      timeZone={timeZone}
      board={calendar && buildBoard(calendar, date)}
      requests={requests && orderRequests(requests)}
      renderedAt={Date.now()}
      summary={
        // The cards' own height, so little moves when they arrive.
        <Suspense fallback={<div className="min-h-26 xl:min-h-31" />}>
          <DayLine />
        </Suspense>
      }
    />
  )
}
