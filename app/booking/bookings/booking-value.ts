import type { BookingDto, BookingValueDto, QuoteDiscountDto, QuoteExtraDto } from "@/lib/service/HsService"

const FROM: Record<QuoteDiscountDto["source"], string> = {
  code: "",
  voucher: ", from a voucher",
  membership: ", from their membership",
  plan: ", from their plan",
}

/** The discount that won, where it comes from, and the smaller one staff chose instead. */
export function discountName({ code, source }: Pick<QuoteDiscountDto, "code" | "source">, chosenCode?: string | null): string {
  const beaten = chosenCode && chosenCode !== code ? `, larger than ${chosenCode}` : ""
  return `${code}${FROM[source]}${beaten}`
}

/**
 * The one discount of a booking. A request that waits and an older booking only have the one that was
 * chosen; the API gives no percentage for one that comes from a membership or its plan.
 */
export function usedDiscount({ appliedDiscount: applied, discount }: Pick<BookingDto, "appliedDiscount" | "discount">) {
  const chosen = discount ?? null
  if (!applied) return chosen && { name: chosen.code, percentOff: chosen.percentOff }
  return { name: discountName(applied, chosen?.code), percentOff: applied.source === "code" ? (chosen?.percentOff ?? null) : null }
}

/** Whether the code the customer typed is used; nothing when the price already names it. */
export function askedCode({ requestedDiscountCode: code, discount, appliedDiscount, isFree, status }: BookingDto) {
  if (!code || isFree || discount?.code === code || appliedDiscount?.code === code) return null
  return { code, state: status === "pending" ? "Not decided yet" : "Not used" }
}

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
  discount: ReturnType<typeof usedDiscount>
  /** The discount is stored but the API only applies it at confirm. */
  discountPending: boolean
}

export function bookingValue(booking: BookingDto): BookingValue {
  const discount = usedDiscount(booking)
  return {
    ...booking.value,
    creditCovered: !booking.isFree && (booking.priceHt ?? null) === null,
    extras: booking.extras ?? [],
    discount,
    discountPending: discount !== null && booking.status === "pending",
  }
}
