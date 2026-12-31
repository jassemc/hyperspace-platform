import type { BookingDiscountDto, BookingDto, BookingValueDto, QuoteExtraDto } from "@/lib/service/HsService"

/**
 * Pure: safe to import from client components. What a booking costs, as the
 * API gives it: the room at list price, what the discount takes off as a
 * negative number, the room after it, the extras and the total. Nothing is
 * added up here. The room figures are null when credits cover it.
 */
export interface BookingValue extends BookingValueDto {
  /** A NULL price on a paid booking means credits cover the room. */
  creditCovered: boolean
  extras: QuoteExtraDto[]
  discount: BookingDiscountDto | null
  /** The discount is stored but the API only applies it at confirm. */
  discountPending: boolean
}

export function bookingValue(booking: BookingDto): BookingValue {
  const discount = booking.discount ?? null
  return {
    ...booking.value,
    creditCovered: !booking.isFree && (booking.priceHt ?? null) === null,
    extras: booking.extras ?? [],
    discount,
    discountPending: discount !== null && booking.status === "pending",
  }
}
