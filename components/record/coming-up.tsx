"use client"

import { StatusTag } from "@/components/status-tag"
import { useOpenBooking } from "@/components/shell/open-booking"
import type { BookingDto } from "@/lib/service/HsService"
import { formatTimeOfDay } from "@/lib/format"
import { whenParts } from "./account"
import { RecordRow, RecordRows, RecordSection, SeeAll } from "./record-section"

type Block = { results: BookingDto[]; total: number }

function Waiting() {
  return <StatusTag tone="waiting">Not confirmed</StatusTag>
}

/** The next bookings, confirmed or waiting for an answer; each opens its details in place. */
export function ComingUp({
  confirmed,
  waiting,
  today,
  timeZone,
  allHref,
}: Readonly<{ confirmed: Block; waiting: Block | null; today: string; timeZone: string; allHref: string }>) {
  const bookings = [...confirmed.results, ...(waiting?.results ?? [])]
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .slice(0, 5)
  const total = confirmed.total + (waiting?.total ?? 0)
  const { openBooking, bookingSheet } = useOpenBooking({ rows: bookings, version: confirmed, timeZone })
  // The last one cancelled stays open to read.
  if (bookings.length === 0) return bookingSheet

  return (
    <RecordSection
      title="Coming up"
      aside={total > bookings.length && <SeeAll href={allHref}>See all {total}</SeeAll>}
    >
      <RecordRows>
        {bookings.map((booking) => {
          const { time, day } = whenParts(booking.startsAt, today, timeZone)
          return (
            <RecordRow
              key={booking.id}
              title={
                <button type="button" className="text-left hover:underline" onClick={() => openBooking(booking.id)}>
                  {booking.title || booking.resource.name}
                </button>
              }
              detail={`${day.charAt(0).toUpperCase()}${day.slice(1)}, ${time} to ${formatTimeOfDay(booking.endsAt, timeZone)}${
                booking.title ? `, ${booking.resource.name}` : ""
              }`}
              aside={booking.status === "pending" && <Waiting />}
            />
          )
        })}
      </RecordRows>
      {bookingSheet}
    </RecordSection>
  )
}
