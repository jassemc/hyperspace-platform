import type { BoardBlock } from "@/app/today/board"
import { formatTimeOfDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import { bookingAt, type CalendarDay, type CalendarRoom, type Span } from "./calendar-day"
import { blockGround, seats } from "./day-board"

const row = "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 py-1.5 text-left focus-visible:outline-3 focus-visible:outline-white"

/** One booking as a line: when, who, and whether it still waits. */
export function BookingLine({
  block,
  timeZone,
  now,
  current,
  room,
  onOpen,
}: Readonly<{
  block: BoardBlock
  timeZone: string
  now: number
  current: boolean
  /** Named where the list mixes rooms. */
  room?: string
  onOpen: (id: string) => void
}>) {
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), timeZone)
  return (
    <button
      type="button"
      data-opens={block.id}
      aria-pressed={current}
      onClick={() => onOpen(block.id)}
      className={cn(row, "text-foreground", blockGround(block, now), current && "shadow-[0_0_0_3px_#0f172a]")}
    >
      <span className="w-28 shrink-0 tabular-nums">
        {at(block.startMs)} to {at(block.endMs)}
      </span>
      <span className="min-w-0 wrap-anywhere">
        <b>{block.name}</b>
        {room && <span className="block text-sm">{room}</span>}
        {block.waiting && <span className="block text-sm">Waiting</span>}
        {block.arrived && <span className="block text-sm">Arrived</span>}
      </span>
    </button>
  )
}

/** The phone's day: each room with its bookings and what is free between them. */
export function DayList({
  day,
  now,
  currentId,
  wanted,
  onOpen,
  onBook,
}: Readonly<{
  day: CalendarDay
  now: number
  currentId: string | null
  wanted: Span | null
  onOpen: (id: string) => void
  onBook: (room: CalendarRoom, time: Span) => void
}>) {
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), day.timeZone)
  const free = (room: CalendarRoom, gap: Span, time: Span) => (
    <li key={`free-${gap.startMs}`}>
      <button type="button" onClick={() => onBook(room, time)} className={cn(row, "border-2 border-dashed border-white")}>
        <span className="w-28 shrink-0 tabular-nums">
          {at(gap.startMs)} to {at(gap.endMs)}
        </span>
        <span>
          Free, <b className="underline underline-offset-3">book</b>
        </span>
      </button>
    </li>
  )

  return (
    <div className="space-y-6">
      {day.rooms.map((room) => {
        const lines = [
          ...room.blocks.map((block) => ({ startMs: block.startMs, block, gap: null })),
          ...room.free.map((gap) => ({ startMs: gap.startMs, block: null, gap })),
        ].toSorted((a, b) => a.startMs - b.startMs)
        return (
          <section key={room.id} aria-label={room.name}>
            <h3 className="pb-2 text-lg font-bold">
              {room.name} <span className="text-base font-normal">{seats(room.seats)}</span>
            </h3>
            <ul className="space-y-2">
              {wanted
                ? free(room, wanted, wanted)
                : lines.map(({ block, gap }) =>
                    block ? (
                      <li key={block.id}>
                        <BookingLine
                          block={block}
                          timeZone={day.timeZone}
                          now={now}
                          current={block.id === currentId}
                          onOpen={onOpen}
                        />
                      </li>
                    ) : (
                      free(room, gap, bookingAt(room, gap.startMs))
                    ),
                  )}
            </ul>
            {!wanted && lines.length === 0 && <p>{room.opens ? "Nothing was booked." : "Closed"}</p>}
          </section>
        )
      })}
    </div>
  )
}
