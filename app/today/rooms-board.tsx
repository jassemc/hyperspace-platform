"use client"

import { useEffect, useRef, useState } from "react"
import { useNow } from "@/components/booking/calendar/use-now"
import { PageTitle } from "@/components/page-title"
import { useOpenBooking } from "@/components/shell/open-booking"
import { QuickActions } from "@/components/shell/quick-actions"
import { formatTimeOfDay } from "@/lib/format"
import type { BookingDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { currentRequest, nextBookings, type Board, type BoardBlock } from "./board"
import { RequestAnswer } from "./request-answer"
import { LOAD_FAILED, SectionTitle } from "./section"

/** Wide enough for a customer's name in an hour; past this the board scrolls. */
const HOUR_PX = 88
const LABEL_PX = 128
/** Stays in view while a long day scrolls under it. */
const roomLabel = "sticky left-0 z-10 w-32 shrink-0 self-stretch bg-primary pr-3"

const onDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(`${date}T00:00:00Z`))

export function RoomsBoard({
  date,
  timeZone,
  board,
  requests,
  renderedAt,
}: Readonly<{
  date: string
  timeZone: string
  /** Null when the rooms could not be loaded; requests can still be answered. */
  board: Board | null
  requests: BookingDto[] | null
  /** The server's clock, so the first paint already knows what is over. */
  renderedAt: number
}>) {
  const now = useNow() || renderedAt
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [answering, setAnswering] = useState<BookingDto | null>(null)
  const { openBooking, bookingDialog } = useOpenBooking()
  const current = currentRequest(requests, pickedId, answering)

  const open = (block: BoardBlock) => {
    if (block.waiting && requests?.some((request) => request.id === block.id)) setPickedId(block.id)
    else openBooking(block.id)
  }

  return (
    <>
      <section
        aria-label="Rooms today"
        className="flex flex-col gap-6 bg-primary px-4 pt-1 pb-7 text-primary-foreground md:px-8"
      >
        <div className="md:text-[3.625rem] [&_h1]:md:text-[length:inherit]">
          <PageTitle light={onDate(date, { day: "numeric", month: "long" })}>
            {onDate(date, { weekday: "long" })}
          </PageTitle>
        </div>

        {!board ? (
          <p className="font-semibold">Could not load the rooms. Reload to try again.</p>
        ) : (
          <>
            {board.closed && <p className="font-semibold">Closed today.</p>}
            {board.rooms.length === 0 ? (
              <p className="font-semibold">No rooms can be booked yet. Add them under Set up.</p>
            ) : (
              <DayGrid board={board} now={now} currentId={current?.id} onOpen={open} />
            )}
          </>
        )}

        {current ? (
          <RequestAnswer
            key={current.id}
            booking={current}
            left={requests?.length ?? 1}
            today={date}
            timeZone={timeZone}
            now={now}
            onAnswering={(busy) => setAnswering(busy ? current : null)}
          />
        ) : requests === null ? (
          <p className="font-semibold">Could not load the booking requests. Reload to try again.</p>
        ) : (
          <p className="text-xl font-extrabold">Every booking request is answered.</p>
        )}
      </section>

      <div className="flex flex-col gap-6 px-4 pt-5 md:hidden">
        <QuickActions tone="phone" />
        <section>
          <SectionTitle>Next in the rooms</SectionTitle>
          {board ? <NextList board={board} now={now} onOpen={open} /> : <p className="pt-2 text-destructive">{LOAD_FAILED}</p>}
        </section>
      </div>
      {bookingDialog}
    </>
  )
}

function DayGrid({
  board,
  now,
  currentId,
  onOpen,
}: Readonly<{ board: Board; now: number; currentId?: string; onOpen: (block: BoardBlock) => void }>) {
  const { timeZone, startMs, endMs, hours } = board
  const nowLeft = ((now - startMs) / (endMs - startMs)) * 100
  const nowShown = nowLeft >= 0 && nowLeft <= 100
  const hourWidth = 100 / hours.length
  const scroller = useRef<HTMLDivElement>(null)

  // A day too long for the screen opens with the last hour or so and what is next in view.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const track = el.scrollWidth - LABEL_PX
    el.scrollLeft = track * ((Date.now() - startMs) / (endMs - startMs)) - 2 * HOUR_PX
  }, [startMs, endMs])

  return (
    <div ref={scroller} className="hidden overflow-x-auto pt-1 pb-1 md:block">
      <div style={{ minWidth: LABEL_PX + hours.length * HOUR_PX }}>
        <div className="flex" aria-hidden="true">
          <div className={roomLabel} />
          <div className="flex flex-1">
            {hours.map((hour) => (
              <div key={hour} className="flex-1 text-sm font-semibold">
                {formatTimeOfDay(new Date(hour).toISOString(), timeZone)}
              </div>
            ))}
          </div>
        </div>
        <div className="flex">
          <div className={roomLabel} />
          <div className="relative h-7.5 flex-1">
            {nowShown && (
              <div
                className="absolute bottom-0 -translate-x-1/2 rounded-md bg-waiting px-2 py-px text-sm font-bold text-foreground"
                style={{ left: `${nowLeft}%` }}
              >
                <span className="sr-only">Now </span>
                {formatTimeOfDay(new Date(now).toISOString(), timeZone)}
              </div>
            )}
          </div>
        </div>
        {board.rooms.map((room) => (
          <div key={room.id} role="group" aria-label={room.name} className="flex items-center">
            <div className={cn(roomLabel, "flex items-center font-bold")}>{room.name}</div>
            <div
              className="relative h-15 flex-1"
              style={{
                background: `repeating-linear-gradient(90deg, #6f97f1 0 1px, transparent 1px ${hourWidth}%)`,
              }}
            >
              {nowShown && (
                <div aria-hidden="true" className="absolute inset-y-0 -ml-px w-0.5 bg-waiting" style={{ left: `${nowLeft}%` }} />
              )}
              {room.blocks.map((block) => {
                const time = formatTimeOfDay(new Date(block.startMs).toISOString(), timeZone)
                const label = block.waiting ? `Waiting, ${time}` : time
                return (
                  <button
                    key={block.id}
                    type="button"
                    title={`${block.name}, ${label}`}
                    aria-label={`${block.name}, ${label}`}
                    aria-pressed={block.waiting ? block.id === currentId : undefined}
                    onClick={() => onOpen(block)}
                    className={cn(
                      "absolute top-1 h-13 overflow-hidden rounded-md px-2 py-1 text-left text-[0.9375rem] leading-tight text-foreground focus-visible:outline-3 focus-visible:outline-white",
                      block.waiting ? "bg-waiting" : block.endMs <= now ? "bg-finished" : "bg-white",
                      block.id === currentId && "shadow-[0_0_0_3px_#0f172a]",
                    )}
                    style={{ left: `${block.left}%`, width: `calc(${block.width}% - 4px)` }}
                  >
                    <span className="block truncate font-bold">{block.name}</span>
                    <span className="block truncate">{block.waiting ? "Waiting" : time}</span>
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

function NextList({
  board,
  now,
  onOpen,
}: Readonly<{ board: Board; now: number; onOpen: (block: BoardBlock) => void }>) {
  const next = nextBookings(board, now)
  if (next.length === 0) return <p className="pt-2">Nothing more is booked today.</p>
  return (
    <ul className="pt-1">
      {next.map((block) => (
        <li key={block.id}>
          <button type="button" onClick={() => onOpen(block)} className="flex min-h-11 w-full items-center gap-3.5 text-left">
            <b className="w-12 shrink-0">{formatTimeOfDay(new Date(block.startMs).toISOString(), board.timeZone)}</b>
            <span>
              {block.name}, {block.room}
              {block.waiting && ", waiting"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
