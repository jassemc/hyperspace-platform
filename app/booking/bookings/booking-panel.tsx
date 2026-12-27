"use client"

import { useEffect, useRef, useState } from "react"
import { DayStrip, PanelHead, PanelNote, PanelRow, PhoneLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { Skeleton } from "@/components/ui/skeleton"
import type { Board } from "@/app/today/board"
import type { BookingDto } from "@/lib/service/HsService"
import { formatRelativeTime } from "@/lib/format"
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
  return (
    <div className="pt-4">
      <DayStrip day={day} blocks={blocks} currentId={booking.id} />
      <p>
        {others === 0
          ? "Nothing else in this room that day"
          : `${others} other ${others === 1 ? "booking" : "bookings"} in this room that day`}
      </p>
    </div>
  )
}

export function BookingPanel({
  booking,
  timeZone,
  onEdit,
  checking,
  ...place
}: Readonly<
  PanelPlace & {
    booking: BookingDto
    timeZone: string
    /** Left out where the page has no booking form. */
    onEdit?: (booking: BookingDto) => void
  }
>) {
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

  const loaded = data === "failed" ? null : data
  const room = loaded?.details.resource
  const typed = loaded?.typed
  const { day, time } = bookingWhen(booking, timeZone)
  const { price, estimate, note } = bookingPrice(booking)

  return (
    <>
      <PanelHead
        {...place}
        noun="booking"
        heading={heading}
        badge={BOOKING_STATUS_LABELS[booking.status]}
        waiting={booking.status === "pending"}
        title={customerOf(booking)}
        below={booking.title}
      >
        {data === null ? (
          <Skeleton className="mt-4 h-20 bg-white/15" />
        ) : loaded?.day ? (
          <RoomDay booking={booking} day={loaded.day} />
        ) : (
          <p className="pt-4">Could not load the room&apos;s day.</p>
        )}
        <dl className="pt-4">
          <PanelRow label="Time">
            {day}, {time}
            <PanelNote>{bookingDuration(booking)}</PanelNote>
          </PanelRow>
          <PanelRow label="Room">
            {booking.resource.name}
            {room && (
              <PanelNote>
                {room.resourceType?.name ?? "Room"}, {room.capacity} {room.capacity === 1 ? "seat" : "seats"}
              </PanelNote>
            )}
            {room && room.amenities.length > 0 && (
              <PanelNote>{room.amenities.map((a) => a.name).join(", ")}</PanelNote>
            )}
          </PanelRow>
          <PanelRow label="Price">
            {price}
            {estimate && (
              <PanelNote>Estimate. The discount applies when you confirm.</PanelNote>
            )}
            {note && <PanelNote>{note}</PanelNote>}
          </PanelRow>
          <PanelRow label="Phone">
            {data === null ? (
              "Loading..."
            ) : loaded?.phone === undefined ? (
              "Could not load"
            ) : loaded.phone ? (
              <PhoneLink phone={loaded.phone} />
            ) : (
              "None given"
            )}
            {typed?.phone && (
              <PanelNote>
                With this request:{" "}
                <PhoneLink phone={typed.phone} />
              </PanelNote>
            )}
          </PanelRow>
          <PanelRow label="Requested">
            {formatRelativeTime(booking.createdAt)}
            <PanelNote>
              {BOOKING_SOURCE_LABELS[booking.source] ?? booking.source}
              {typed?.name && `, as ${typed.name}`}
              {typed?.company && `, for ${typed.company}`}
            </PanelNote>
          </PanelRow>
        </dl>
        <div className="flex flex-wrap gap-2.5 pt-3">
          <BookingActions booking={booking} disabled={checking} onEdit={onEdit && (() => onEdit(booking))} onDone={() => heading.current?.focus()} />
        </div>
      </PanelHead>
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
