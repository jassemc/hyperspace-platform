"use client"

import { useState, type ReactNode } from "react"
import { DayBoard } from "@/components/booking/calendar/day-board"
import { useNow } from "@/components/booking/calendar/use-now"
import { PageTitle } from "@/components/page-title"
import { useOpenBooking } from "@/components/shell/open-booking"
import { QuickActions } from "@/components/shell/quick-actions"
import { formatTimeOfDay } from "@/lib/format"
import type { BookingDto } from "@/lib/service/HsService"
import { currentRequest, nextBookings, type Board, type BoardBlock } from "./board"
import { RequestAnswer } from "./request-answer"
import { LOAD_FAILED, SectionTitle } from "./section"

const onDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(`${date}T00:00:00Z`))

export function RoomsBoard({
  date,
  timeZone,
  board,
  requests,
  renderedAt,
  summary,
}: Readonly<{
  date: string
  timeZone: string
  /** Null when the rooms could not be loaded; requests can still be answered. */
  board: Board | null
  requests: BookingDto[] | null
  /** The server's clock, so the first paint already knows what is over. */
  renderedAt: number
  /** The day in one line, under the date. */
  summary: ReactNode
}>) {
  const now = useNow() || renderedAt
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [answering, setAnswering] = useState<BookingDto | null>(null)
  const { openBooking, bookingSheet } = useOpenBooking({ version: board, timeZone })
  const current = currentRequest(requests, pickedId, answering)

  const open = (block: BoardBlock) => {
    if (block.waiting && requests?.some((request) => request.id === block.id)) setPickedId(block.id)
    else openBooking(block.id)
  }

  return (
    <>
      <section
        id="rooms"
        aria-label="Rooms today"
        className="flex flex-col gap-6 bg-primary px-4 pt-1 pb-7 text-primary-foreground md:px-8"
      >
        <div>
          <div className="md:text-[3.625rem] [&_h1]:md:text-[length:inherit]">
            <PageTitle light={onDate(date, { day: "numeric", month: "long" })}>
              {onDate(date, { weekday: "long" })}
            </PageTitle>
          </div>
          {summary}
        </div>

        {!board ? (
          <p className="font-semibold">Could not load the rooms. Reload to try again.</p>
        ) : (
          <>
            {board.closed && <p className="font-semibold">Closed today.</p>}
            {board.rooms.length === 0 ? (
              <p className="font-semibold">No rooms can be booked yet. Add them under Space.</p>
            ) : (
              <div className="hidden md:block">
                <DayBoard board={board} now={now} currentId={current?.id} onOpen={open} marksUnpaid />
              </div>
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
      {bookingSheet}
    </>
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
              {block.name}
              {block.unpaid && " unpaid"}, {block.room}
              {block.waiting && ", waiting"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
