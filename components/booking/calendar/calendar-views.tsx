"use client"

import { useMemo, useState } from "react"
import { BookingFormDialog } from "@/app/booking/bookings/booking-form-dialog"
import type { BookingLookups } from "@/app/booking/bookings/lookups"
import { useBookingBeside } from "@/app/booking/bookings/use-booking-beside"
import { useSelectedBooking } from "@/app/booking/bookings/use-selected-booking"
import { AutoRefresh } from "@/app/today/auto-refresh"
import { Button } from "@/components/ui/button"
import { dayKey } from "@/lib/format"
import type { BookingCalendarDto, BookingDto } from "@/lib/service/HsService"
import { wallClockToUtcMs } from "@/lib/slots"
import { cn } from "@/lib/utils"
import { buildDay, findRooms, isOver, type CalendarRoom, type Span } from "./calendar-day"
import { monthWeeks, weekDays } from "./calendar-state"
import { CalendarToolbar } from "./calendar-toolbar"
import { DayBoard } from "./day-board"
import { DayList } from "./day-list"
import { FreeRoomSearch, firstSearch, lengthLimits, type TimeRange } from "./free-room-search"
import { MonthBoard } from "./month-board"
import type { CalendarViewState } from "./types"
import { useCalendarAddress } from "./use-calendar-address"
import { useNow } from "./use-now"
import { WeekBoard, WeekList } from "./week-board"

export function CalendarViews({
  calendar,
  state,
  lookups,
  renderedAt,
}: Readonly<{
  calendar: BookingCalendarDto
  state: CalendarViewState
  /** Fetched by the section so the form opens with no requests. */
  lookups: BookingLookups
  /** The server's clock, so the first paint already knows what is over. */
  renderedAt: number
}>) {
  const { go, loading } = useCalendarAddress()
  const now = useNow() || renderedAt
  const timeZone = calendar.timezone
  const today = dayKey(new Date(now).toISOString(), timeZone)
  const { view, date } = state

  const [search, setSearch] = useState<TimeRange | null>(null)
  const [booking, setBooking] = useState<{ room: CalendarRoom; time: Span } | null>(null)
  const [editing, setEditing] = useState<BookingDto | null>(null)

  const selected = useSelectedBooking({ rows: null, version: calendar, enabled: true })
  const beside = useBookingBeside({ selected, timeZone, onEdit: setEditing })

  // Day is the default, so the address leaves it out.
  const openDay = (day: string) => go({ date: day, calendarView: null })

  const days = useMemo(() => {
    const dates =
      view === "day" ? [date] : view === "week" ? weekDays(date) : monthWeeks(date).flat().filter((day) => day !== null)
    return dates.map((day) => buildDay(calendar, day, now))
  }, [calendar, view, date, now])

  const wanted =
    view === "day" && search
      ? {
          startMs: wallClockToUtcMs(date, search.from, timeZone),
          endMs: wallClockToUtcMs(date, search.to, timeZone),
        }
      : null
  const over = wanted !== null && isOver(wanted.startMs, now)
  const found = wanted && (over ? { free: [], otherLength: [] } : findRooms(days[0].rooms, wanted))
  const day = found ? { ...days[0], rooms: found.free } : days[0]
  const onlyRoom = state.resourceId && calendar.resources[0]?.resource.name

  const shared = { days, today, now, currentId: selected.id, onOpen: beside.open, onDay: openDay }
  const book = (room: CalendarRoom, time: Span) => setBooking({ room, time })

  return (
    <div className="flex items-start gap-4">
      <section
        aria-label="Calendar"
        aria-busy={loading}
        className="mx-4 min-w-0 flex-1 rounded-xl bg-primary p-4 text-primary-foreground md:p-6"
      >
        <CalendarToolbar view={view} date={date} today={today} onGo={go} />
        {view === "day" && calendar.resources.length > 0 && (
          <FreeRoomSearch
            search={search}
            onChange={setSearch}
            canBook={days[0].rooms.some((room) => room.free.length > 0)}
            onStart={() => setSearch(firstSearch(days[0], now))}
          />
        )}
        {state.resourceId && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
            {onlyRoom ? (
              <span>
                Only <b>{onlyRoom}</b> is shown.
              </span>
            ) : (
              <span>The chosen room cannot be booked.</span>
            )}
            <Button variant="sky" size="touch" onClick={() => go({ resourceId: null })}>
              Show all rooms
            </Button>
          </p>
        )}

        <div className={cn("pt-5 transition-opacity", loading && "opacity-50")}>
          {calendar.resources.length === 0 ? (
            !state.resourceId && (
              <p className="font-semibold">
                {state.resourceTypeId
                  ? "No room of this type can be booked."
                  : "No rooms can be booked yet. Add them under Space."}
              </p>
            )
          ) : view === "month" ? (
            <MonthBoard {...shared} />
          ) : view === "week" ? (
            <>
              <div className="hidden md:block">
                <WeekBoard {...shared} onBook={book} />
              </div>
              <div className="md:hidden">
                <WeekList {...shared} />
              </div>
            </>
          ) : wanted && day.rooms.length === 0 ? (
            <p className="text-lg font-bold">
              {over ? "This time has passed. Choose a later one, or record it with New booking." : `No room can be booked from ${search!.from} to ${search!.to}.`}
            </p>
          ) : (
            <>
              {day.closed && <p className="pb-3 font-semibold">Closed this day.</p>}
              <div className="hidden md:block">
                <DayBoard
                  board={day}
                  now={now}
                  currentId={selected.id}
                  wanted={wanted}
                  onOpen={(block) => beside.open(block.id)}
                  onBook={book}
                />
              </div>
              <div className="md:hidden">
                <DayList day={day} now={now} currentId={selected.id} wanted={wanted} onOpen={beside.open} onBook={book} />
              </div>
            </>
          )}
          {found?.otherLength.map((room) => (
            <p key={room.id} className="pt-3">
              <b>{room.name}</b> is free then, but only for {lengthLimits(room)}.
            </p>
          ))}
        </div>
      </section>
      {beside.aside}
      {beside.sheet}

      {booking && (
        <BookingFormDialog
          key={`${booking.room.id}-${booking.time.startMs}`}
          isOpen
          onClose={() => setBooking(null)}
          prefill={{
            resourceId: booking.room.id,
            resourceName: booking.room.name,
            startsAt: new Date(booking.time.startMs).toISOString(),
            endsAt: new Date(booking.time.endMs).toISOString(),
          }}
          resources={lookups.resources}
          members={lookups.members}
          companies={lookups.companies}
          timeZone={timeZone}
        />
      )}
      {editing && (
        <BookingFormDialog
          key={editing.id}
          isOpen
          onClose={() => setEditing(null)}
          editingBooking={editing}
          resources={lookups.resources}
          members={lookups.members}
          companies={lookups.companies}
          timeZone={timeZone}
        />
      )}
      <AutoRefresh />
    </div>
  )
}
