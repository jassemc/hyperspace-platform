import type { BookingDto } from "@/lib/service/HsService"
import { formatPriceHt } from "@/lib/format"
import { bookingValue, valueBreakdown } from "./booking-value"
import { FREE_REASON_LABELS } from "./free-reason"

/** What a booking costs, and what the figure is made of when there is something to explain. */
export function bookingPrice(booking: BookingDto): {
  price: string
  /** The discount only applies when staff confirm. */
  estimate: boolean
  note: string | null
} {
  if (booking.isFree) {
    const note = booking.freeReason ? FREE_REASON_LABELS[booking.freeReason] : null
    return { price: "Free", estimate: false, note }
  }
  const value = bookingValue(booking)
  // No price means credits cover the room; only extras, if any, are charged.
  if (value.creditCovered && value.extras.length === 0) {
    return { price: "Paid with credits", estimate: false, note: null }
  }
  return { price: formatPriceHt(value.totalHt), estimate: value.discountPending, note: valueBreakdown(value) }
}
