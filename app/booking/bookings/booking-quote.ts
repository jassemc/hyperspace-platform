import type { BookingQuoteDto } from "@/lib/service/HsService"
import { formatPriceHt } from "@/lib/format"

export interface QuoteSummary {
  lines: { label: string; amount: string }[]
  /** With VAT: what the customer hands over. */
  total: string
  note: string | null
}

/** Sums of prices pick up float noise that would print as a third decimal. */
const money = (value: number) => formatPriceHt(Math.round(value * 1000) / 1000)

function credits(quote: BookingQuoteDto): string {
  const unit = quote.bookingMode === "daily" ? "day" : "hour"
  return `${quote.creditsCovered} ${unit}${quote.creditsCovered === 1 ? "" : "s"} of credit`
}

/** The price check as lines a person can read out to the customer. */
export function quoteSummary(quote: BookingQuoteDto, isFree: boolean): QuoteSummary {
  if (isFree) {
    const normal = quote.grandTotalTtc > 0 ? `Normally ${money(quote.grandTotalTtc)} with VAT.` : null
    return { lines: [], total: "Free", note: normal }
  }

  const lines: QuoteSummary["lines"] = []
  if (quote.creditsCovered > 0) lines.push({ label: "Room", amount: credits(quote) })
  const roomPrice = quote.roomListHt ?? quote.priceHt
  if (roomPrice !== null && roomPrice !== undefined) {
    lines.push({ label: quote.creditsCovered > 0 ? "Rest of the room" : "Room", amount: money(roomPrice) })
  }
  if (quote.discount) {
    lines.push({ label: `Discount ${quote.discount.code}`, amount: money(-quote.discount.amountHt) })
  }
  for (const extra of quote.extras) lines.push({ label: extra.name, amount: money(extra.priceHt) })
  const vat = quote.grandTotalTtc - quote.grandTotalHt
  if (vat > 0) lines.push({ label: "VAT", amount: money(vat) })

  return {
    lines,
    total: money(quote.grandTotalTtc),
    note: quote.creditsCovered > 0 && quote.grandTotalTtc === 0 ? "Paid with credits." : null,
  }
}

/** What still has to be chosen before the booking can be made, or null. */
export function missingParts(chosen: { room: boolean; customer: boolean; time: boolean }): string | null {
  const parts = [!chosen.room && "a room", !chosen.customer && "a customer", !chosen.time && "a time"].filter(Boolean)
  if (parts.length === 0) return null
  const last = parts.pop()
  return `Choose ${parts.length > 0 ? `${parts.join(", ")} and ${last}` : last}.`
}
