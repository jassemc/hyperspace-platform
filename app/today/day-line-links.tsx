import { Armchair, Bell, CalendarDays, UserRoundCheck, type LucideIcon } from "lucide-react"
import { pageResult } from "@/lib/search-params"
import { cn } from "@/lib/utils"
import type { CheckinDto, WaitingDto } from "@/lib/service/HsService"
import { buildBoard } from "./board"
import { confirmedBookings, dayLine, type DayPart } from "./day-line"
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

const ICONS: Record<DayPart["id"], LucideIcon> = {
  "in-the-space": Armchair,
  rooms: CalendarDays,
  expected: UserRoundCheck,
  waiting: Bell,
}

/** Yellow when something waits for staff, as in the menu. */
function PartCard({ id, label, figure, of, note }: Readonly<DayPart>) {
  const Icon = ICONS[id]
  const waits = id === "waiting" && figure > 0
  return (
    <a
      href={`#${id}`}
      className={cn(
        "group flex h-full flex-col rounded-xl px-2.5 py-2.5 text-foreground transition-shadow hover:shadow-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white @2xl:px-4 @2xl:py-3.5",
        waits ? "bg-waiting" : "bg-background",
      )}
    >
      <span className="flex items-start justify-between gap-2 text-xs leading-tight font-medium @lg:text-sm @2xl:text-base">
        {label}
        <span
          aria-hidden="true"
          className={cn("-mt-0.5 -mr-1 hidden size-8 shrink-0 @2xl:grid place-items-center rounded-full", waits ? "bg-foreground/10" : "bg-tint text-later")}
        >
          <Icon className="size-4" />
        </span>
      </span>
      <span className="mt-auto flex flex-wrap items-baseline gap-x-2.5 pt-1">
        <span className="text-xl leading-tight font-extrabold @2xl:text-[2rem] tracking-[-0.03em] tabular-nums">
          {figure}
          {of && <span className="font-extralight"> {of}</span>}
        </span>
        {note && <span className={cn("hidden text-sm @2xl:inline", !waits && "text-muted-foreground")}>{note}</span>}
      </span>
    </a>
  )
}

/** How the day stands, each part a way down to its section. */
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

  const parts = dayLine(
    {
      people: checkins ? pageResult<CheckinDto>(checkins).total : null,
      seats: occupancy?.[0]?.capacity ?? null,
      bookings: calendar && confirmedBookings(buildBoard(calendar, date)),
      expected: expected ? expected.people.length : null,
      waiting: requests && waiting ? requests.length + waitingTotal(waiting) : null,
    },
    Date.now(),
    timeZone,
  )

  return (
    // Always one line, whatever the width: without much room the cards leave out the icon and the note.
    <div className="@container pt-4 pb-2">
      <ul className="grid auto-cols-fr grid-flow-col gap-2 @2xl:gap-4">
        {parts.map((part) => (
          <li key={part.id} className="min-w-0">
            <PartCard {...part} />
          </li>
        ))}
      </ul>
    </div>
  )
}
