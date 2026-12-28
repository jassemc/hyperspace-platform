"use client"

import { TickList } from "@/components/form/tick-list"
import { chosenBookings, creditBookingOptions } from "./credit-booking-options"
import type { useCreditBookings } from "./use-credit-bookings"

/** Asks which confirmed bookings the new credits pay for. Posts the ticked ones as `creditBookingIds`. */
export function CreditBookings({ bookings, failed, leftOut, setLeftOut }: Readonly<ReturnType<typeof useCreditBookings>>) {
  if (failed) {
    return (
      <p className="text-sm text-muted-foreground">
        Their confirmed bookings could not be checked, so none will be paid with the new credits. You can still edit a booking later to use them.
      </p>
    )
  }
  if (bookings.length === 0) return null
  return (
    <TickList
      label="Use the new credits for these bookings?"
      hint="Untick a booking that is already paid, or that should keep its price."
      name="creditBookingIds"
      options={creditBookingOptions(bookings, leftOut)}
      empty=""
      value={chosenBookings(bookings, leftOut)}
      onChange={(chosen) =>
        setLeftOut([
          ...leftOut.filter((id) => !bookings.some(({ bookingId }) => bookingId === id)),
          ...bookings.map(({ bookingId }) => bookingId).filter((id) => !chosen.includes(id)),
        ])
      }
    />
  )
}
