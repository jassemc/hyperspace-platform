import type { BookingDto } from "@/lib/service/HsService"
import { formatPriceHt } from "@/lib/format"
import { bookingValue } from "./booking-value"
import { FREE_REASON_LABELS } from "./free-reason"

/** What a booking costs, and what the figure is made of when there is something to explain. */
export function bookingPrice(booking: BookingDto): {
  price: string
  /** The discount only applies when staff confirm. */
  estimate: boolean
  lines: string[]
} {
  const value = bookingValue(booking)
  const { extras, discount, creditCovered } = value
  if (booking.isFree) {
    const reason = booking.freeReason ? [FREE_REASON_LABELS[booking.freeReason]] : []
    return { price: "Free", estimate: false, lines: [...reason, ...extras.map(({ name }) => `With ${name}`)] }
  }
  // No price means credits cover the room; only extras, if any, are charged.
  if (creditCovered && extras.length === 0) return { price: "Paid with credits", estimate: false, lines: [] }

  const lines: string[] = []
  if (extras.length > 0 || discount) {
    lines.push(creditCovered ? "Room paid with credits" : `Room ${formatPriceHt(value.roomListHt)}`)
    if (discount && value.discountHt !== 0) {
      const percent = discount.percentOff ? ` (${discount.percentOff} %)` : ""
      lines.push(`${discount.code}${percent} −${formatPriceHt(-value.discountHt)}`)
    }
    lines.push(...extras.map(({ name, priceHt }) => `${name} ${formatPriceHt(priceHt)}`))
  }
  return { price: formatPriceHt(value.totalHt), estimate: value.discountPending, lines }
}
