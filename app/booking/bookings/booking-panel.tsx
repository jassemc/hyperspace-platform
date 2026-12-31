"use client"

import { StatusTag } from "@/components/status-tag"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { DayStrip, PanelFoot, PanelHead, PanelNote, PanelRow, PanelText, panelLink, PhoneLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { NamedIcon } from "@/components/named-icon"
import { Skeleton } from "@/components/ui/skeleton"
import type { Board } from "@/app/today/board"
import type { BookingDto } from "@/lib/service/HsService"
import { creditText } from "@/lib/benefits"
import { formatDateTime, formatRelativeTime } from "@/lib/format"
import { roomUrl } from "@/lib/navigation-config"
import { getBookingPanelAction, type BookingPanelData } from "./actions"
import { BookingActions } from "./booking-actions"
import { bookedExtras, bookingPrice } from "./booking-price"
import { creditsLeft } from "./credit-question"
import { BOOKING_SOURCE_LABELS, BOOKING_STATUS_LABELS, BOOKING_STATUS_TONES } from "./booking-status"
import { bookingDuration, bookingWhen } from "./booking-when"
import { HoldLapsed } from "./hold-lapsed"

export const customerOf = (booking: BookingDto) =>
  booking.member?.fullName ?? booking.company?.name ?? "No customer"

const customerPage = ({ member, company }: BookingDto) =>
  member ? `/community/members/${member.id}` : company ? `/community/companies/${company.id}` : undefined

/** Whether the code the customer typed is used; nothing when the price already names it. */
function askedCode({ requestedDiscountCode: code, discount, isFree, status }: BookingDto) {
  if (!code || isFree || discount?.code === code) return null
  return { code, state: status === "pending" ? "Not decided yet" : "Not used" }
}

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
  const { id, resourceId, memberId, companyId, startsAt, source, status, isFree, updatedAt } = booking

  // Again after every change, which can move the time or use credits.
  useEffect(() => {
    let stale = false
    getBookingPanelAction({ id, resourceId, memberId, companyId, startsAt, source, status, isFree }, timeZone).then(
      (loaded) => !stale && setData(loaded),
      () => !stale && setData("failed"),
    )
    return () => {
      stale = true
    }
  }, [id, resourceId, memberId, companyId, startsAt, source, status, isFree, updatedAt, timeZone])

  const loaded = data === "failed" ? null : data
  const room = loaded?.details.resource
  const typed = loaded?.typed
  const { day, time } = bookingWhen(booking, timeZone)
  const { price, estimate, lines } = bookingPrice(booking)
  const extras = bookedExtras(booking, room)
  const asked = askedCode(booking)
  const credits = loaded?.details.credits ?? []
  const unused = loaded?.creditOptions?.use

  return (
    <PanelHead
      {...place}
      noun="booking"
      heading={heading}
      badge={<StatusTag tone={BOOKING_STATUS_TONES[booking.status] ?? "off"}>{BOOKING_STATUS_LABELS[booking.status]}</StatusTag>}
      title={customerOf(booking)}
      href={customerPage(booking)}
      below={booking.title}
      actions={
        <BookingActions
          booking={booking}
          customer={customerOf(booking)}
          creditOptions={loaded?.creditOptions}
          disabled={checking}
          onEdit={onEdit && (() => onEdit(booking))}
          onDone={() => heading.current?.focus()}
        />
      }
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
        {booking.arrivedAt && <PanelRow label="Arrived">{formatDateTime(booking.arrivedAt, timeZone)}</PanelRow>}
        <PanelRow label="Room">
          <Link href={roomUrl(booking.resource.id, room?.resourceType?.slug)} prefetch={false} className={panelLink}>
            {booking.resource.name}
          </Link>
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
          {price.endsWith("TND") ? `${price} HT` : price}
          {estimate && (
            <PanelNote>Estimate. The discount applies when you confirm.</PanelNote>
          )}
          {lines.map((line) => (
            <PanelNote key={line}>{line}</PanelNote>
          ))}
        </PanelRow>
        {extras.length > 0 && (
          <div className="border-t border-white/30 py-2.5">
            <dt>Extras</dt>
            <dd className="pt-1.5">
              <ul className="flex flex-wrap gap-1.5">
                {extras.map(({ id: extraId, name, icon, price: extraPrice }) => (
                  <li
                    key={extraId}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-sm text-foreground"
                  >
                    {/* The icon comes with the room: its place stays free until then. */}
                    {data === null ? (
                      <span className="size-4 shrink-0" />
                    ) : (
                      <NamedIcon icon={icon} className="size-4 shrink-0 text-primary" />
                    )}
                    <span className="wrap-anywhere">{name}</span>
                    {extraPrice && <span className="shrink-0 font-bold tabular-nums">{extraPrice}</span>}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        {asked && (
          <PanelRow label="Their code">
            {asked.code}
            <PanelNote>{asked.state}</PanelNote>
          </PanelRow>
        )}
        {credits.length > 0 && (
          <PanelRow label="Credits used">
            {credits.map((credit) => (
              <span key={credit.id} className="block">
                {creditText(credit.creditType, Math.abs(credit.delta))}
                {credit.expiresAt && <PanelNote>Expires {formatDateTime(credit.expiresAt, timeZone)}</PanelNote>}
              </span>
            ))}
          </PanelRow>
        )}
        {unused && (
          <PanelRow label={credits.length > 0 ? "Credits left" : "Credits"}>
            {credits.length === 0 && "None used"}
            <PanelNote>{creditsLeft(unused)}</PanelNote>
          </PanelRow>
        )}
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
          <PanelNote>{formatDateTime(booking.createdAt, timeZone)}</PanelNote>
          <PanelNote>
            <HoldLapsed booking={booking} />
          </PanelNote>
        </PanelRow>
        {booking.guests.length > 0 && (
          <PanelText label={`Guests (${booking.guests.length})`}>{booking.guests.join("\n")}</PanelText>
        )}
        {booking.cancelReason && <PanelText label="Reason">{booking.cancelReason}</PanelText>}
        {booking.notes && <PanelText label="Notes">{booking.notes}</PanelText>}
      </dl>
      {(data === "failed" || loaded?.details.error) && (
        <p role="alert" className="border-t border-white/30 py-2.5 font-bold">
          Some details could not be loaded. Reload to try again.
        </p>
      )}
      <PanelFoot id={booking.id} noun="booking">
        Updated {formatDateTime(booking.updatedAt, timeZone)}
      </PanelFoot>
    </PanelHead>
  )
}
