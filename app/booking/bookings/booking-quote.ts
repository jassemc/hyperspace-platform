import type { BookingDto, BookingQuoteDto } from "@/lib/service/HsService"
import { chooseFirst } from "@/components/form/missing"
import { formatHt, formatTtcAmount as money, formatTtc, priceTtc } from "@/lib/format"
import { discountName } from "./booking-value"

export interface QuoteSummary {
  lines: { label: string; amount: string }[]
  /** With VAT: what the customer hands over. */
  total: string
  /** The total without VAT. */
  ht?: string
  note: string | null
}

function credits(quote: BookingQuoteDto): string {
  const unit = quote.bookingMode === "daily" ? "day" : "hour"
  return `${quote.creditsCovered} ${unit}${quote.creditsCovered === 1 ? "" : "s"} of credit`
}

/** Why a voucher that was sent is not used. */
function whyUnused({ isFree, discount, priceHt }: { isFree?: boolean; discount?: unknown; priceHt?: number | null }): string {
  if (isFree) return "The booking is free"
  if (discount) return "Their own discount is larger"
  return priceHt === null || priceHt === undefined ? "Credits pay for the room" : "There is nothing to take off"
}

/** What staff are told once a booking is saved and the voucher sent with it was not used, or null. `before` is the one it had. */
export function unusedVoucher(
  { isFree, voucherCode: used, appliedDiscount, priceHt }: Pick<BookingDto, "isFree" | "voucherCode" | "appliedDiscount" | "priceHt">,
  { voucherCode: sent, before }: { voucherCode?: string | null; before?: string },
): string | null {
  if (!sent || used) return null
  return `${whyUnused({ isFree, discount: appliedDiscount, priceHt })}, so the voucher ${sent === before ? "is not used any more" : "stays open"}.`
}

/** The price check as lines a person can read out to the customer. `chosenCode` is the discount staff chose. */
export function quoteSummary(quote: BookingQuoteDto, isFree: boolean, chosenCode?: string): QuoteSummary {
  if (isFree) {
    const notes = [
      quote.grandTotalTtc > 0 && `Normally ${formatTtc(quote.grandTotalTtc)}.`,
      typeof quote.voucherApplies === "boolean" && "A free booking does not use the voucher.",
    ].filter(Boolean)
    return { lines: [], total: "Free", note: notes.join(" ") || null }
  }

  const withVat = (amountHt: number) => money(priceTtc(amountHt, quote.vatRate ?? 0))
  const lines: QuoteSummary["lines"] = []
  if (quote.creditsCovered > 0) lines.push({ label: "Room", amount: credits(quote) })
  const roomPrice = quote.roomListHt ?? quote.priceHt
  if (roomPrice !== null && roomPrice !== undefined) {
    lines.push({ label: quote.creditsCovered > 0 ? "Rest of the room" : "Room", amount: withVat(roomPrice) })
  }
  if (quote.discount) {
    lines.push({ label: `Discount ${discountName(quote.discount, chosenCode)}`, amount: withVat(quote.discount.amountHt) })
  }
  for (const extra of quote.extras) lines.push({ label: extra.name, amount: money(extra.totalTtc) })

  const note = () => {
    if (quote.voucherApplies === false) return `${whyUnused(quote)}, so the voucher stays open.`
    return quote.creditsCovered > 0 && quote.grandTotalTtc === 0 ? "Paid with credits." : null
  }
  return { lines, total: formatTtc(quote.grandTotalTtc), ht: formatHt(quote.grandTotalHt), note: note() }
}

/** What still has to be chosen before the booking can be made, or null. */
export function missingParts(chosen: { room: boolean; customer: boolean; time: boolean }): string | null {
  return chooseFirst([!chosen.room && "a room", !chosen.customer && "a customer", !chosen.time && "a time"])
}
