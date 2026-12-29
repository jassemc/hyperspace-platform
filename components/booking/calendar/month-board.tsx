import { formatTimeOfDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import { CLOSURE_GROUND } from "./closure-ground"
import { moreLabel, type CalendarDay } from "./calendar-day"
import { dayName, monthWeeks } from "./calendar-state"
import { blockGround } from "./day-board"

/** More than this and the rest is on the day itself. */
const SHOWN = 3

/** A month of days. Each opens; the phone shows how many bookings, a wider screen which ones. */
export function MonthBoard({
  days,
  today,
  now,
  currentId,
  onOpen,
  onDay,
}: Readonly<{
  days: CalendarDay[]
  today: string
  now: number
  currentId: string | null
  onOpen: (id: string) => void
  onDay: (date: string) => void
}>) {
  const byDate = new Map(days.map((day) => [day.date, day]))
  const weeks = monthWeeks(days[0].date)
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name) => (
            <th key={name} scope="col" abbr={name} className="pb-2 text-left text-sm font-semibold md:px-2">
              {name.slice(0, 3)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, index) => (
          <tr key={index}>
            {week.map((date, weekday) => {
              const day = date && byDate.get(date)
              if (!day) return <td key={weekday} className="border-t border-white/40" />
              const bookings = day.rooms
                .flatMap((room) => room.blocks.map((block) => ({ ...block, room: room.name })))
                .toSorted((a, b) => a.startMs - b.startMs)
              const waiting = bookings.filter((block) => block.waiting).length
              const blocked = day.rooms.filter((room) => room.closures.length > 0).map((room) => room.name)
              const count = bookings.length === 1 ? "1 booking" : `${bookings.length} bookings`
              return (
                <td key={weekday} className="relative h-16 border-t border-white/40 p-1 align-top md:h-28">
                  <button
                    type="button"
                    onClick={() => onDay(day.date)}
                    aria-label={[
                      `Open ${dayName(day.date, { weekday: "long", day: "numeric", month: "long" })}`,
                      day.date === today && "today",
                      day.closed && "closed",
                      bookings.length > 0 && count,
                      waiting > 0 && `${waiting} waiting`,
                      blocked.length > 0 && `blocked: ${blocked.join(", ")}`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    className="absolute inset-0.5 flex cursor-pointer flex-col items-start rounded-md p-1 hover:bg-white/15 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-white md:flex-row md:gap-2"
                  >
                    <span
                      className={cn(
                        "min-w-7 rounded-md px-1 text-center font-bold tabular-nums",
                        day.date === today && "bg-waiting text-foreground",
                      )}
                    >
                      {Number(day.date.slice(8))}
                    </span>
                    {day.closed && <span className="text-xs md:pt-0.5 md:text-sm">Closed</span>}
                    {bookings.length > 0 && (
                      <span
                        className={cn(
                          "mt-1 min-w-7 rounded-md px-1 text-center text-sm font-bold text-foreground md:hidden",
                          waiting > 0 ? "bg-waiting" : "bg-white",
                        )}
                      >
                        {bookings.length}
                      </span>
                    )}
                    {waiting > 0 && <span className="text-xs md:hidden">waiting</span>}
                    {blocked.length > 0 && <span className={cn("mt-1 rounded-sm px-1 text-xs md:hidden", CLOSURE_GROUND)}>blocked</span>}
                  </button>
                  <ul className="pointer-events-none relative hidden space-y-1 pt-8 md:block">
                    {blocked.length > 0 && (
                      <li title={blocked.join(", ")} className={cn("truncate rounded-md px-1.5 py-1 text-sm", CLOSURE_GROUND)}>
                        Blocked: {blocked.join(", ")}
                      </li>
                    )}
                    {bookings.slice(0, SHOWN).map((block) => {
                      const time = formatTimeOfDay(new Date(block.startMs).toISOString(), day.timeZone)
                      const label = `${block.name}, ${block.room}, ${block.waiting ? "waiting, " : ""}${time}`
                      return (
                        <li key={block.id}>
                          <button
                            type="button"
                            data-opens={block.id}
                            title={label}
                            aria-label={label}
                            aria-pressed={block.id === currentId}
                            onClick={() => onOpen(block.id)}
                            className={cn(
                              "pointer-events-auto block min-h-7 w-full cursor-pointer truncate rounded-md px-1.5 text-left text-sm text-foreground focus-visible:outline-3 focus-visible:outline-white",
                              blockGround(block, now),
                              block.id === currentId && "shadow-[0_0_0_3px_#0f172a]",
                            )}
                          >
                            {block.waiting && "Waiting "}
                            <span className="tabular-nums">{time}</span> <b>{block.name}</b>
                          </button>
                        </li>
                      )
                    })}
                    {bookings.length > SHOWN && (
                      <li className="px-1.5 text-sm font-bold">{moreLabel(bookings.slice(SHOWN))}</li>
                    )}
                  </ul>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
