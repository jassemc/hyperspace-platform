import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { formatSum } from "@/lib/format"
import type { InvoiceDto } from "@/lib/service/HsService"

/** What a refund does, and what it leaves for staff to cancel themselves. */
export function refundWords({ totalTtc, charges }: Pick<InvoiceDto, "totalTtc" | "charges">): string {
  const pass = charges.some(({ membershipId }) => membershipId)
  const booking = charges.some(({ bookingId }) => bookingId)
  const gives = `This gives back the whole receipt, ${formatSum(totalTtc)}.`
  if (pass && booking) return `${gives} It does not cancel the pass, the membership or the booking.`
  if (pass) return `${gives} It does not cancel the pass or the membership.`
  return booking ? `${gives} It does not cancel the booking.` : gives
}

/** Where each pass, membership and booking on a ticket opens, named by its line. */
export function soldLinks(charges: InvoiceDto["charges"]): { href: string; label: string }[] {
  const links = new Map<string, string>()
  for (const { kind, description, membershipId, bookingId } of charges) {
    if (kind === "discount") continue
    const href = membershipId ? membershipPath(membershipId) : bookingId ? `/booking/bookings?booking=${bookingId}` : null
    if (href && !links.has(href)) links.set(href, description)
  }
  return [...links].map(([href, label]) => ({ href, label }))
}

/** The timbre a switch to an invoice collects. An amount that could not be loaded is still asked for. */
export const timbreOf = (stampDuty: number | undefined): { asked: boolean; amount: string | null } => ({
  asked: stampDuty !== 0,
  amount: stampDuty ? formatSum(stampDuty) : null,
})

/** What an invoice comes to as a ticket, which has no timbre. */
export const priceOnTicket = ({ totalTtc, stampDuty }: Pick<InvoiceDto, "totalTtc" | "stampDuty">): number =>
  Math.round((totalTtc - stampDuty) * 1000) / 1000

const RECORDS_NOW = "A receipt records the payment now. If the customer pays later,"

/** Beside a receipt that is about to be made from charges. */
export const PAID_NOW_WORDS = `${RECORDS_NOW} do not make it yet: leave the charge to invoice, or keep the draft.`

/** Before an invoice or a draft becomes a receipt. */
export const switchPaidNowWords = ({ number }: Pick<InvoiceDto, "number">): string =>
  `${RECORDS_NOW} keep the ${number ? "invoice" : "draft"} and switch it when they pay.`
