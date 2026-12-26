"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { X } from "lucide-react"
import { SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import type { Board } from "@/app/today/board"
import type { BookingDto } from "@/lib/service/HsService"
import { formatRelativeTime, formatTimeOfDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import { getBookingPanelAction, type BookingPanelData } from "./actions"
import { BookingActions } from "./booking-actions"
import { bookingPrice } from "./booking-price"
import { BookingSections } from "./booking-sections"
import { BOOKING_SOURCE_LABELS, BOOKING_STATUS_LABELS } from "./booking-status"
import { bookingDuration, bookingWhen } from "./booking-when"

export const customerOf = (booking: BookingDto) =>
  booking.member?.fullName ?? booking.company?.name ?? "No customer"

/** The room's whole day, so an answer never needs the calendar. */
function RoomDay({ booking, day }: Readonly<{ booking: BookingDto; day: Board }>) {
  const blocks = day.rooms.find((room) => room.id === booking.resourceId)?.blocks
  // The calendar leaves out a room that can no longer be booked: unknown, not free.
  if (!blocks) return <p className="pt-4">The day of this room is not available.</p>
  const others = blocks.filter((block) => block.id !== booking.id).length
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), day.timeZone)
  return (
    <div className="pt-4">
      <div aria-hidden="true" className="relative h-9 rounded-md bg-white/15">
        {blocks.map((block) => (
          <span
            key={block.id}
            className={cn(
              "absolute inset-y-1 min-w-1 rounded-sm",
              block.id === booking.id ? "bg-white" : "border border-white/70 bg-white/25",
            )}
            style={{ left: `${block.left}%`, width: `${block.width}%` }}
          />
        ))}
      </div>
      <p aria-hidden="true" className="flex justify-between pt-1 text-sm tabular-nums">
        <span>{at(day.startMs)}</span>
        <span>{at(day.endMs)}</span>
      </p>
      <p>
        {others === 0
          ? "Nothing else in this room that day"
          : `${others} other ${others === 1 ? "booking" : "bookings"} in this room that day`}
      </p>
    </div>
  )
}

function Row({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-white/30 py-2.5">
      <dt>{label}</dt>
      <dd className="min-w-0 text-right font-bold tabular-nums wrap-anywhere">{children}</dd>
    </div>
  )
}

export function BookingPanel({
  booking,
  timeZone,
  inSheet = false,
  focusOnOpen,
  checking,
  onEdit,
  onClose,
}: Readonly<{
  booking: BookingDto
  timeZone: string
  /** A sheet traps focus, names itself and brings its own close button. */
  inSheet?: boolean
  /** Opened by a click on this page, so reading goes on here. */
  focusOnOpen: boolean
  /** Being read again after the list changed. */
  checking: boolean
  onEdit: (booking: BookingDto) => void
  onClose: () => void
}>) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [data, setData] = useState<BookingPanelData | "failed" | null>(null)
  const { id, resourceId, memberId, companyId, startsAt, source, updatedAt } = booking

  // Again after every change, which can move the time or use credits.
  useEffect(() => {
    let stale = false
    getBookingPanelAction({ id, resourceId, memberId, companyId, startsAt, source }, timeZone).then(
      (loaded) => !stale && setData(loaded),
      () => !stale && setData("failed"),
    )
    return () => {
      stale = true
    }
  }, [id, resourceId, memberId, companyId, startsAt, source, updatedAt, timeZone])

  const focusHeading = useCallback(() => heading.current?.focus(), [])
  useEffect(() => {
    if (focusOnOpen && !inSheet) focusHeading()
  }, [focusOnOpen, inSheet, focusHeading])

  const loaded = data === "failed" ? null : data
  const room = loaded?.details.resource
  const typed = loaded?.typed
  const { day, time } = bookingWhen(booking, timeZone)
  const { price, estimate, note } = bookingPrice(booking)
  const title = (
    <h2 ref={heading} tabIndex={-1} className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-white outline-none wrap-anywhere">
      {customerOf(booking)}
    </h2>
  )

  return (
    <>
      <div className={cn("bg-primary p-5 text-primary-foreground", !inSheet && "rounded-xl")}>
        <div className="flex min-h-8 items-start justify-between gap-3 pb-2">
          <span
            className={cn(
              "rounded-md px-2 py-0.5 font-bold text-foreground",
              booking.status === "pending" ? "bg-waiting" : "bg-white",
            )}
          >
            {BOOKING_STATUS_LABELS[booking.status]}
          </span>
          {!inSheet && (
            <button
              type="button"
              onClick={onClose}
              className="-mt-1.5 -mr-2 flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="size-5" />
              <span className="sr-only">Close booking</span>
            </button>
          )}
        </div>
        {inSheet ? <SheetTitle asChild>{title}</SheetTitle> : title}
        {booking.title && <p className="wrap-anywhere">{booking.title}</p>}
        {data === null ? (
          <Skeleton className="mt-4 h-20 bg-white/15" />
        ) : loaded?.day ? (
          <RoomDay booking={booking} day={loaded.day} />
        ) : (
          <p className="pt-4">Could not load the room&apos;s day.</p>
        )}
        <dl className="pt-4">
          <Row label="Time">
            {day}, {time}
            <span className="block text-sm font-normal">{bookingDuration(booking)}</span>
          </Row>
          <Row label="Room">
            {booking.resource.name}
            {room && (
              <span className="block text-sm font-normal">
                {room.resourceType?.name ?? "Room"}, {room.capacity} {room.capacity === 1 ? "seat" : "seats"}
              </span>
            )}
            {room && room.amenities.length > 0 && (
              <span className="block text-sm font-normal">{room.amenities.map((a) => a.name).join(", ")}</span>
            )}
          </Row>
          <Row label="Price">
            {price}
            {estimate && (
              <span className="block text-sm font-normal">Estimate. The discount applies when you confirm.</span>
            )}
            {note && <span className="block text-sm font-normal">{note}</span>}
          </Row>
          <Row label="Phone">
            {data === null ? (
              "Loading..."
            ) : loaded?.phone === undefined ? (
              "Could not load"
            ) : loaded.phone ? (
              <a href={`tel:${loaded.phone.replace(/\s+/g, "")}`} className="underline underline-offset-3">
                {loaded.phone}
              </a>
            ) : (
              "None given"
            )}
            {typed?.phone && (
              <span className="block text-sm font-normal">
                With this request:{" "}
                <a href={`tel:${typed.phone.replace(/\s+/g, "")}`} className="font-bold underline underline-offset-3">
                  {typed.phone}
                </a>
              </span>
            )}
          </Row>
          <Row label="Requested">
            {formatRelativeTime(booking.createdAt)}
            <span className="block text-sm font-normal">
              {BOOKING_SOURCE_LABELS[booking.source] ?? booking.source}
              {typed?.name && `, as ${typed.name}`}
            </span>
          </Row>
        </dl>
        <div className="flex flex-wrap gap-2.5 pt-3">
          <BookingActions booking={booking} onBlue disabled={checking} onEdit={() => onEdit(booking)} onDone={focusHeading} />
        </div>
      </div>
      <div className="space-y-5 px-5 py-5">
        {(data === "failed" || loaded?.details.error) && (
          <p className="text-destructive">Some details could not be loaded. Reload to try again.</p>
        )}
        {data !== "failed" && (
          <BookingSections booking={booking} details={loaded?.details ?? null} timeZone={timeZone} />
        )}
      </div>
    </>
  )
}
