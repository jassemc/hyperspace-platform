"use client"

import { useState } from "react"
import { bookingValue } from "@/app/booking/bookings/booking-value"
import { CancelBookingAlert } from "@/app/booking/bookings/cancel-booking-alert"
import { ConfirmBookingDialog } from "@/app/booking/bookings/confirm-booking-dialog"
import { HoldLapsed } from "@/app/booking/bookings/hold-lapsed"
import { useBookingMutations } from "@/app/booking/bookings/use-booking-mutations"
import { Button } from "@/components/ui/button"
import { formatPriceHt, formatRelativeTime } from "@/lib/format"
import type { BookingDto } from "@/lib/service/HsService"
import { requestWhen } from "./board"

/** One pending request at a time, answered through the existing dialogs. */
export function RequestAnswer({
  booking,
  left,
  today,
  timeZone,
  now,
  onAnswering,
}: Readonly<{
  booking: BookingDto
  left: number
  today: string
  timeZone: string
  now: number
  /** True while a question about this request is open. */
  onAnswering: (busy: boolean) => void
}>) {
  const { pending, confirm, cancel } = useBookingMutations(booking)
  const [asking, setAsking] = useState<"confirm" | "decline" | null>(null)
  const ask = (question: typeof asking) => {
    setAsking(question)
    onAnswering(question !== null)
  }
  const { creditCovered, totalHt } = bookingValue(booking)
  const price = booking.isFree ? "free" : creditCovered ? "paid with credits" : formatPriceHt(totalHt)
  const customer = booking.member?.fullName || booking.company?.name || booking.title || "Booking"

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-7 gap-y-4">
      <div className="min-w-0 flex-[1_1_24rem] max-md:basis-full">
        <p className="font-semibold">
          {left === 1 ? "1 booking request to answer" : `${left} booking requests to answer`}
        </p>
        <h2 className="pt-1 text-2xl leading-tight font-extrabold tracking-tight md:text-3xl">
          {customer} <span className="font-extralight">{booking.resource.name}</span>
        </h2>
        <p className="pt-1.5">
          {requestWhen(booking, today, timeZone)}, {price}. Asked {formatRelativeTime(booking.createdAt, new Date(now))}.
          {Date.parse(booking.startsAt) <= now && <b> Start time has passed.</b>}
        </p>
        <HoldLapsed booking={booking} now={new Date(now)} />
        {booking.notes && <p className="line-clamp-2">{booking.notes}</p>}
      </div>
      <div className="flex gap-2.5 max-md:w-full">
        <Button variant="waiting" size="touch" className="max-md:flex-1" disabled={pending !== null} onClick={() => ask("confirm")}>
          Confirm booking
        </Button>
        <Button variant="sky" size="touch" disabled={pending !== null} onClick={() => ask("decline")}>
          Decline
        </Button>
      </div>
      {asking === "confirm" && (
        <ConfirmBookingDialog
          onOpenChange={(open) => !open && ask(null)}
          booking={booking}
          pending={pending === "confirm"}
          onConfirm={async (opts) => {
            const answer = await confirm(opts)
            if (answer === true) ask(null)
            return answer
          }}
        />
      )}
      <CancelBookingAlert
        open={asking === "decline"}
        onOpenChange={(open) => !open && ask(null)}
        booking={booking}
        label={`${customer}'s booking of ${booking.resource.name}`}
        pending={pending === "cancel"}
        onConfirm={async (reason) => {
          if (await cancel(reason)) ask(null)
        }}
      />
    </div>
  )
}
