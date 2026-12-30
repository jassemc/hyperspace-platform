import { pageResult } from "@/lib/search-params"
import type { CheckinDto, WaitingDto } from "@/lib/service/HsService"
import { buildBoard } from "./board"
import { dayLine } from "./day-line"
import { loadCalendar, loadDay, loadExpected, loadOccupancy, loadOpenCheckins, loadRequests, loadWaiting } from "./today-data"

const waitingTotal = (waiting: WaitingDto) =>
  [
    waiting.newOpportunities,
    waiting.followUp,
    waiting.readyToInvoice,
    waiting.invoicesToIssue,
    waiting.overdueInvoices,
    waiting.toRenew,
    waiting.startingThisWeek,
    waiting.endingSoon,
  ].reduce((sum, { total }) => sum + total, 0)

/** The day in one line, each part a way down to its section. */
export async function DayLine() {
  const [{ date, timeZone }, checkins, occupancy, calendar, expected, requests, waiting] = await Promise.all([
    loadDay(),
    loadOpenCheckins(),
    loadOccupancy(),
    loadCalendar(),
    loadExpected(),
    loadRequests(),
    loadWaiting(),
  ])

  const input = {
    people: checkins ? pageResult<CheckinDto>(checkins).total : null,
    seats: occupancy?.[0]?.capacity ?? null,
    bookings:
      calendar &&
      buildBoard(calendar, date).rooms.flatMap(({ name, blocks }) =>
        blocks.map((block) => ({ startsAt: new Date(block.startMs).toISOString(), room: name })),
      ),
    expected: expected ? expected.people.length : null,
    waiting: requests && waiting ? requests.length + waitingTotal(waiting) : null,
  }
  // In the order dayLine writes its parts, which leaves out the same ones.
  const anchors = [
    input.people !== null && "#in-the-space",
    input.bookings && "#rooms",
    input.expected !== null && "#expected",
    input.waiting !== null && "#waiting",
  ].filter((anchor) => typeof anchor === "string")

  return (
    <ul className="flex flex-wrap gap-x-5 font-semibold">
      {dayLine(input, Date.now(), timeZone).map((part, i) => (
        <li key={anchors[i]}>
          <a href={anchors[i]} className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-white">
            {part}
          </a>
        </li>
      ))}
    </ul>
  )
}
