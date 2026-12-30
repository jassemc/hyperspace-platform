import type { BoardBlock } from "@/app/today/board"
import { formatTimeOfDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import { CLOSURE_GROUND } from "./closure-ground"
import { bookingAt, moreLabel, type CalendarDay, type CalendarRoom, type Span } from "./calendar-day"
import { dayName } from "./calendar-state"
import { blockGround } from "./day-board"
import { seats } from "./seats"
import { BookingLine } from "./day-list"

/** More than this and the rest is on the day itself. */
const SHOWN = 4

interface WeekProps {
  days: CalendarDay[]
  today: string
  now: number
  currentId: string | null
  onOpen: (id: string) => void
  onDay: (date: string) => void
}

/** Rooms down the side, the seven days across, each booking with its time and customer. */
export function WeekBoard({
  days,
  today,
  now,
  currentId,
  onOpen,
  onDay,
  onBook,
}: Readonly<WeekProps & { onBook: (room: CalendarRoom, time: Span) => void }>) {
  const { timeZone, rooms } = days[0]
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), timeZone)
  return (
    <div className="overflow-x-auto pb-1">
      <table className="w-full min-w-[62rem] table-fixed border-separate border-spacing-0 text-left">
        <thead>
          <tr>
            <th className="sticky left-0 z-20 w-32 bg-primary">
              <span className="sr-only">Room</span>
            </th>
            {days.map(({ date }) => (
              <th key={date} scope="col" className="px-1 pb-1 font-normal">
                <DayButton date={date} today={today} onDay={onDay} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rooms.map(({ id, name, seats: count }, index) => (
            <tr key={id}>
              <th scope="row" className="sticky left-0 z-20 border-t border-white/40 bg-primary py-3 pr-3 align-top leading-tight">
                <span className="block font-bold">{name}</span>
                <span className="text-sm font-normal">{seats(count)}</span>
              </th>
              {days.map((day) => {
                const room = day.rooms[index]
                const hidden = room.blocks.slice(SHOWN)
                return (
                  <td key={day.date} className="relative h-24 border-t border-l border-white/40 p-1 align-top">
                    {room.free.length > 0 && (
                      <button
                        type="button"
                        aria-label={`Book ${name} on ${dayName(day.date, { weekday: "long", day: "numeric", month: "long" })}`}
                        onClick={() => onBook(room, bookingAt(room, room.free[0].startMs))}
                        className="group absolute inset-1 flex cursor-pointer items-end rounded-md border-2 border-dashed border-transparent px-2 pb-1 font-bold hover:border-white hover:bg-white/15 focus-visible:outline-3 focus-visible:outline-white"
                      >
                        <span className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">Book</span>
                      </button>
                    )}
                    {!room.opens && <p className="px-2 py-1 text-sm">Closed</p>}
                    <ul className="pointer-events-none relative space-y-1 pb-7">
                      {room.closures.map((closure) => (
                        <li key={closure.id} className={cn("rounded-md px-2 py-1 text-[0.9375rem] leading-tight", CLOSURE_GROUND)}>
                          <span className="block truncate font-bold" title={closure.reason}>
                            Blocked, {closure.reason}
                          </span>
                          <span className="block text-sm tabular-nums">
                            {at(closure.startMs)} to {at(closure.endMs)}
                          </span>
                        </li>
                      ))}
                      {room.blocks.slice(0, SHOWN).map((block) => (
                        <li key={block.id}>
                          <WeekBlock block={block} at={at} now={now} current={block.id === currentId} onOpen={onOpen} />
                        </li>
                      ))}
                      {hidden.length > 0 && (
                        <li>
                          <button
                            type="button"
                            onClick={() => onDay(day.date)}
                            className="pointer-events-auto min-h-8 cursor-pointer px-2 text-left font-bold underline underline-offset-3 focus-visible:outline-3 focus-visible:outline-white"
                          >
                            {moreLabel(hidden)}
                          </button>
                        </li>
                      )}
                    </ul>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function WeekBlock({
  block,
  at,
  now,
  current,
  onOpen,
}: Readonly<{
  block: BoardBlock
  at: (ms: number) => string
  now: number
  current: boolean
  onOpen: (id: string) => void
}>) {
  const time = `${at(block.startMs)} to ${at(block.endMs)}`
  return (
    <button
      type="button"
      data-opens={block.id}
      title={`${block.name}, ${block.waiting ? "waiting, " : ""}${time}`}
      aria-pressed={current}
      onClick={() => onOpen(block.id)}
      className={cn(
        "pointer-events-auto block min-h-11 w-full cursor-pointer rounded-md px-2 py-1 text-left text-[0.9375rem] leading-tight text-foreground focus-visible:outline-3 focus-visible:outline-white",
        blockGround(block, now),
        current && "shadow-[0_0_0_3px_#0f172a]",
      )}
    >
      <span className="block truncate font-bold">{block.name}</span>
      <span className="block text-sm tabular-nums">{time}</span>
      {block.waiting && <span className="block text-sm">Waiting</span>}
    </button>
  )
}

function DayButton({ date, today, onDay }: Readonly<{ date: string; today: string; onDay: (date: string) => void }>) {
  return (
    <button
      type="button"
      onClick={() => onDay(date)}
      aria-label={`Open ${dayName(date, { weekday: "long", day: "numeric", month: "long" })}${date === today ? ", today" : ""}`}
      className={cn(
        "min-h-11 cursor-pointer rounded-md px-2 text-left text-lg font-bold hover:underline focus-visible:outline-3 focus-visible:outline-white md:text-base",
        date === today && "min-h-8 bg-waiting text-foreground",
      )}
    >
      {dayName(date, { weekday: "short", day: "numeric" })}
      {date === today && ", today"}
    </button>
  )
}

/** The phone's week: day after day, with every room's bookings in one list. */
export function WeekList({ days, today, now, currentId, onOpen, onDay }: Readonly<WeekProps>) {
  return (
    <div className="space-y-5">
      {days.map((day) => {
        const bookings = day.rooms
          .flatMap((room) => room.blocks.map((block) => ({ block, room: room.name })))
          .toSorted((a, b) => a.block.startMs - b.block.startMs)
        const blocked = day.rooms.filter((room) => room.closures.length > 0).map((room) => room.name)
        return (
          <section key={day.date}>
            <h3 className="-mx-2 pb-1 [&>button]:mx-0">
              <DayButton date={day.date} today={today} onDay={onDay} />
            </h3>
            {blocked.length > 0 && <p className="pb-1">Blocked: {blocked.join(", ")}</p>}
            {bookings.length === 0 ? (
              <p>{day.closed ? "Closed" : "Nothing booked"}</p>
            ) : (
              <ul className="space-y-2">
                {bookings.map(({ block, room }) => (
                  <li key={block.id}>
                    <BookingLine
                      block={block}
                      room={room}
                      timeZone={day.timeZone}
                      now={now}
                      current={block.id === currentId}
                      onOpen={onOpen}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
