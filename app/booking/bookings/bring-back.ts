import type { ActionState } from "@/lib/action-state"
import { formatTtc } from "@/lib/format"
import type { BookingDto, BringBackPreviewDto } from "@/lib/service/HsService"
import { BOOKING_FORM_PROBLEMS } from "./booking-problems"
import { PROBLEMS, TAKEN_SINCE } from "./booking-rules"

type Cancelled = Pick<BookingDto, "statusBeforeCancel" | "isFree" | "priceHt" | "startsAt" | "endsAt">

function outcome({ status, voucherLost, choice }: BringBackPreviewDto, { statusBeforeCancel, isFree, priceHt }: Cancelled): string {
  if (statusBeforeCancel === null) return "It was cancelled before the app kept its price. It waits for an answer again, at today’s price."
  if (status === "pending") return "It waits for an answer again."
  if (isFree) return "It is confirmed again, still free."
  if (!choice.withoutCredits) return "It is confirmed again, paid with credits."
  const { totalHt, totalTtc } = choice.withoutCredits
  if (totalHt === 0) return "It is confirmed again, with nothing to pay."
  const price = formatTtc(totalTtc)
  if (priceHt === null || priceHt === undefined) {
    return `It is confirmed again. Credits paid for it before; in money it costs today’s price, ${price}.`
  }
  return voucherLost ? `It is confirmed again for ${price}.` : `It is confirmed again at the agreed price, ${price}.`
}

/** What happens to a cancelled booking that is brought back, a sentence each. */
export function bringBackText(preview: BringBackPreviewDto, booking: Cancelled, now: Date = new Date()): string[] {
  const { refundedInvoice, choice } = preview
  const time = new Date(booking.endsAt) <= now ? "This time is already over." : new Date(booking.startsAt) <= now ? "This time has already started." : null
  const billedAgain = refundedInvoice && choice.withoutCredits?.totalHt
    ? `${refundedInvoice} was already refunded, so this is billed again${choice.newCredits > 0 ? ", unless credits pay for it" : ""}.`
    : null
  return [
    outcome(preview, booking),
    ...(preview.voucherLost ? [`Voucher ${preview.voucherLost} can no longer be used, so the price is without it.`] : []),
    ...(billedAgain ? [billedAgain] : []),
    ...(time ? [time] : []),
  ]
}

const MAKE_NEW = "so it cannot come back. Make a new booking instead."

const REFUSED: Record<string, string> = {
  ...BOOKING_FORM_PROBLEMS,
  ...PROBLEMS,
  booking_conflict: TAKEN_SINCE,
  outside_booking_times: `The room is no longer open at this time, ${MAKE_NEW}`,
  duration_out_of_bounds: `The room can no longer be booked for this length of time, ${MAKE_NEW}`,
  extra_not_offered: `One of its extras is no longer offered with this room, ${MAKE_NEW}`,
}

/** Why it cannot come back. The problem type goes, so nothing puts other words in its place. */
export const bringBackRefusal = ({ error, problemType }: ActionState): string =>
  REFUSED[problemType ?? ""] ?? error ?? "The booking could not be brought back."
