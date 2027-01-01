import type { BookingDto, ResourceDto } from "@/lib/service/HsService"
import { formatHt, formatTtc } from "@/lib/format"
import { bookingValue } from "./booking-value"
import { FREE_REASON_LABELS } from "./free-reason"

/** What a booking costs, and what the figure is made of besides its extras when there is something to explain. */
export function bookingPrice(booking: BookingDto): {
  price: string
  /** The price without VAT; null when it is not an amount. */
  ht: string | null
  /** The discount only applies when staff confirm. */
  estimate: boolean
  lines: string[]
} {
  const value = bookingValue(booking)
  const { extras, discount, creditCovered } = value
  if (booking.isFree) {
    const reason = booking.freeReason ? [FREE_REASON_LABELS[booking.freeReason]] : []
    return { price: "Free", ht: null, estimate: false, lines: reason }
  }
  // No price means credits cover the room; only extras, if any, are charged.
  if (creditCovered && extras.length === 0) return { price: "Paid with credits", ht: null, estimate: false, lines: [] }

  const lines: string[] = []
  if (extras.length > 0 || discount) {
    lines.push(creditCovered ? "Room paid with credits" : `Room ${formatTtc(value.roomListTtc ?? 0)}`)
    if (discount && value.discountHt !== 0) {
      const percent = discount.percentOff ? ` (${discount.percentOff}%)` : ""
      lines.push(`${discount.name}${percent}: −${formatTtc(-value.discountTtc)}`)
    }
  }
  return { price: formatTtc(value.totalTtc), ht: formatHt(value.totalHt), estimate: value.discountPending, lines }
}

/** The extras as they were booked. The booking keeps no icon, so it comes from the room's prices. */
export function bookedExtras(
  { extras, isFree }: Pick<BookingDto, "extras" | "isFree">,
  room: Pick<ResourceDto, "rates"> | null | undefined,
) {
  const offered = (room?.rates ?? []).flatMap((rate) => rate.extras)
  return (extras ?? []).map(({ extraId, name, totalTtc }) => ({
    id: extraId,
    name,
    icon: offered.find(({ id }) => id === extraId)?.amenityIcon ?? null,
    /** Nothing in a free booking, which charges none of them. */
    price: isFree ? null : formatTtc(totalTtc),
  }))
}
