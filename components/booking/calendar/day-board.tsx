"use client"

import { useEffect, useRef, useState } from "react"
import { Check } from "lucide-react"
import type { Board, BoardBlock } from "@/app/today/board"
import { formatTimeOfDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import { CLOSURE_GROUND } from "./closure-ground"
import { seats } from "./seats"
import { bookingAt, startAt, type CalendarRoom, type Span } from "./calendar-day"

/** Wide enough for a customer's name in an hour; past this the board scrolls. */
const HOUR_PX = 88
const LABEL_PX = 128
/** Too narrow for the time and "unpaid" side by side. */
const ROOM_FOR_BOTH = 90 * 60_000
/** Too narrow for the usual margins. */
const SHORT = 45 * 60_000
/** Stays in view while a long day scrolls under it. */
const roomLabel = "sticky left-0 z-10 w-32 shrink-0 self-stretch bg-primary pr-3"

/** Today draws the bookings alone; the calendar also what is closed and free. */
type BoardRoom = Board["rooms"][number] & Partial<CalendarRoom>

/** One day on the blue ground: rooms down the side, hours across. */
export function DayBoard<Room extends BoardRoom>({
  board,
  now,
  currentId,
  onOpen,
  onBook,
  wanted,
  marksUnpaid,
}: Readonly<{
  board: Omit<Board, "rooms"> & { rooms: Room[] }
  now: number
  /** The booking shown in full elsewhere on the page. */
  currentId?: string | null
  onOpen: (block: BoardBlock) => void
  /** Without it free time is not offered. */
  onBook?: (room: Room, time: Span) => void
  /** Offers this time only, in place of every free one. */
  wanted?: Span | null
  /** Says which bookings are still to be paid. */
  marksUnpaid?: boolean
}>) {
  const { timeZone, startMs, endMs, hours } = board
  const share = (ms: number) => ((ms - startMs) / (endMs - startMs)) * 100
  const place = (span: Span) => ({ left: `${share(span.startMs)}%`, width: `${share(span.endMs) - share(span.startMs)}%` })
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), timeZone)
  const nowLeft = share(now)
  const nowShown = nowLeft >= 0 && nowLeft <= 100
  const hourWidth = 100 / hours.length
  const scroller = useRef<HTMLDivElement>(null)

  // A day too long for the screen opens with the last hour or so and what is next in view.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const passed = (Date.now() - startMs) / (endMs - startMs)
    el.scrollLeft = passed > 0 && passed < 1 ? (el.scrollWidth - LABEL_PX) * passed - 2 * HOUR_PX : 0
  }, [startMs, endMs])

  // On the calendar the open booking takes a third of the width: keep its block in view.
  const follows = Boolean(onBook)
  useEffect(() => {
    const el = scroller.current
    const block = follows && currentId ? el?.querySelector<HTMLElement>(`[data-opens="${currentId}"]`) : null
    if (!el || !block) return
    const view = el.getBoundingClientRect()
    const box = block.getBoundingClientRect()
    if (box.left < view.left + LABEL_PX) el.scrollLeft += box.left - view.left - LABEL_PX - 8
    else if (box.right > view.right) {
      // A block wider than the board shows its start.
      el.scrollLeft += Math.min(box.right - view.right + 8, box.left - view.left - LABEL_PX - 8)
    }
  }, [follows, currentId, startMs, endMs])

  return (
    <div ref={scroller} className="overflow-x-auto pt-1 pb-1">
      <div style={{ minWidth: LABEL_PX + hours.length * HOUR_PX }}>
        <div className="flex" aria-hidden="true">
          <div className={roomLabel} />
          <div className="flex flex-1">
            {hours.map((hour) => (
              <div key={hour} className="flex-1 text-sm font-semibold">
                {at(hour)}
              </div>
            ))}
          </div>
        </div>
        <div className="flex">
          <div className={roomLabel} />
          <div className={cn("relative flex-1", nowShown ? "h-7.5" : "h-1.5")}>
            {nowShown && (
              <div
                className="absolute bottom-0 -translate-x-1/2 rounded-md bg-waiting px-2 py-px text-sm font-bold text-foreground"
                style={{ left: `${nowLeft}%` }}
              >
                <span className="sr-only">Now </span>
                {at(now)}
              </div>
            )}
          </div>
        </div>
        {board.rooms.map((room) => (
          <div key={room.id} role="group" aria-label={room.name} className="flex items-center">
            <div className={cn(roomLabel, "flex flex-col justify-center leading-tight")}>
              <span className="font-bold">{room.name}</span>
              {room.seats !== undefined && <span className="text-sm">{seats(room.seats)}</span>}
            </div>
            <div
              className="relative h-15 flex-1"
              style={{
                background: `repeating-linear-gradient(90deg, #6f97f1 0 1px, transparent 1px ${hourWidth}%)`,
              }}
            >
              {room.closed?.map((span) => (
                <div
                  key={span.startMs}
                  className="absolute inset-y-0.5 flex items-center overflow-hidden bg-blue-800 px-2 text-sm"
                  style={place(span)}
                >
                  <span className="truncate">Closed</span>
                </div>
              ))}
              {room.closures.map((closure) => (
                <div
                  key={closure.id}
                  title={`${closure.reason}, ${at(closure.startMs)} to ${at(closure.endMs)}`}
                  className={cn("absolute top-1 h-13 overflow-hidden rounded-md px-2 py-1 text-[0.9375rem] leading-tight", CLOSURE_GROUND)}
                  style={place(closure)}
                >
                  <span className="block truncate font-bold">Blocked</span>
                  <span className="block truncate">{closure.reason}</span>
                </div>
              ))}
              {onBook &&
                (wanted ? (
                  <button
                    type="button"
                    onClick={() => onBook(room, wanted)}
                    aria-label={`Book ${room.name}, ${at(wanted.startMs)} to ${at(wanted.endMs)}`}
                    className="absolute top-1 h-13 cursor-pointer overflow-hidden rounded-md border-2 border-dashed border-white px-2 text-left font-bold hover:bg-white/15 focus-visible:outline-3 focus-visible:outline-white"
                    style={place(wanted)}
                  >
                    Book
                  </button>
                ) : (
                  room.free?.map((gap) => (
                    <FreeTime
                      key={gap.startMs}
                      gap={gap}
                      room={room}
                      at={at}
                      style={place(gap)}
                      onBook={(time) => onBook(room, time)}
                    />
                  ))
                ))}
              {nowShown && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -ml-px w-0.5 bg-waiting"
                  style={{ left: `${nowLeft}%` }}
                />
              )}
              {room.blocks.map((block) => {
                const time = `${at(block.startMs)} to ${at(block.endMs)}`
                const unpaid = marksUnpaid && block.unpaid
                const short = block.endMs - block.startMs < SHORT
                const label = `${block.name}, ${unpaid ? "unpaid, " : ""}${block.waiting ? "waiting, " : block.arrived ? "arrived, " : ""}${time}`
                return (
                  <button
                    key={block.id}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={block.waiting || onBook ? block.id === currentId : undefined}
                    data-opens={block.id}
                    onClick={() => onOpen(block)}
                    className={cn(
                      "absolute top-1 h-13 cursor-pointer overflow-hidden rounded-md py-1 text-left text-foreground focus-visible:outline-3 focus-visible:outline-white",
                      short ? "px-1 text-sm" : "px-2 text-[0.9375rem]",
                      "leading-tight",
                      blockGround(block, now),
                      block.id === currentId && "shadow-[0_0_0_3px_#0f172a]",
                    )}
                    style={{ left: `${block.left}%`, width: `calc(${block.width}% - 4px)` }}
                  >
                    <span className="flex items-center gap-1 font-bold">
                      {block.arrived && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" strokeWidth={3} />}
                      <span className="truncate">{block.name}</span>
                    </span>
                    {/* Half an hour has no room for "unpaid" in the usual size and margins. */}
                    <span className={cn("block", short && unpaid && !block.waiting ? "-mx-1 text-center text-xs" : "truncate")}>
                      {secondLine(block, unpaid, at)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** When it starts, and whether it is still to be paid. */
function secondLine(block: BoardBlock, unpaid: boolean | undefined, at: (ms: number) => string) {
  if (block.waiting) return "Waiting"
  if (!unpaid) return at(block.startMs)
  return block.endMs - block.startMs < ROOM_FOR_BOTH ? "unpaid" : `${at(block.startMs)} unpaid`
}

/** Yellow waits for an answer, pale is over, white is still to come. */
export const blockGround = (block: Pick<BoardBlock, "waiting" | "endMs">, now: number) =>
  block.waiting ? "bg-waiting" : block.endMs <= now ? "bg-finished" : "bg-white"

/** One button for the whole gap: the pointer chooses the half hour, the keyboard gets the first. */
function FreeTime({
  gap,
  room,
  at,
  style,
  onBook,
}: Readonly<{
  gap: Span
  room: BoardRoom
  at: (ms: number) => string
  style: React.CSSProperties
  onBook: (time: Span) => void
}>) {
  const [pointed, setPointed] = useState<number | null>(null)
  const length = gap.endMs - gap.startMs
  const timeAt = (startMs: number) => bookingAt({ minMin: room.minMin ?? null, maxMin: room.maxMin ?? null }, startMs)
  const underPointer = (event: React.MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return startAt(gap, gap.startMs + ((event.clientX - box.left) / box.width) * length, room.needsMin ?? 60)
  }
  const ghost = pointed === null ? null : timeAt(pointed)

  return (
    <button
      type="button"
      aria-label={`Book ${room.name}, free ${at(gap.startMs)} to ${at(gap.endMs)}`}
      onPointerMove={(event) => event.pointerType === "mouse" && setPointed(underPointer(event))}
      onPointerLeave={() => setPointed(null)}
      // A key press is a click without a place.
      onClick={(event) => onBook(timeAt(event.detail === 0 ? gap.startMs : underPointer(event)))}
      className="absolute top-1 h-13 cursor-pointer rounded-md focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-white"
      style={style}
    >
      {ghost && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 flex flex-col justify-center overflow-hidden rounded-md border-2 border-dashed border-white bg-white/15 px-2 text-left text-[0.9375rem] leading-tight"
          style={{
            left: `${((ghost.startMs - gap.startMs) / length) * 100}%`,
            width: `${((ghost.endMs - ghost.startMs) / length) * 100}%`,
          }}
        >
          <span className="font-bold">Book</span>
          <span>{at(ghost.startMs)}</span>
        </span>
      )}
    </button>
  )
}
