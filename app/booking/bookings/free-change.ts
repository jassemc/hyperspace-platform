import type { BookingPriceOptionDto } from "@/lib/service/HsService"
import { formatHt, formatTtcAmount as money, formatTtc } from "@/lib/format"
import type { QuoteSummary } from "./booking-quote"

/** What happens to the money of a saved booking that becomes free, or paid again. */
export function freeChangeNote(was: boolean, now: boolean, billed: boolean): string | null {
  if (was === now) return null
  if (!now) return "It is charged at the price shown, like a new booking."
  return billed
    ? "It is already on an invoice or receipt: a refund line is added, to bill on a credit note or a refund receipt."
    : "Its charge is removed and credits are given back."
}

/** The answer that uses no credits. A booking that was free has no price to keep. */
export const withoutCreditsLabel = ({ editing, freeChanged }: { editing: boolean; freeChanged: boolean }): string =>
  editing && !freeChanged ? "Keep the price" : "Pay without credits"

/** What the booking costs after that change. */
export function freeChangeSummary(isFree: boolean, price: BookingPriceOptionDto | null): QuoteSummary {
  if (isFree || !price) return { lines: [], total: "Free", note: null }
  const lines = price.extras.map(({ name, totalTtc }) => ({ label: name, amount: money(totalTtc) }))
  if (price.roomTtc !== null) lines.unshift({ label: price.credits > 0 ? "Rest of the room" : "Room", amount: money(price.roomTtc) })
  if (price.credits > 0) lines.unshift({ label: "Room", amount: `${price.credits} ${price.credits === 1 ? "hour" : "hours"} of credit` })
  return { lines, total: formatTtc(price.totalTtc), ht: formatHt(price.totalHt), note: null }
}
