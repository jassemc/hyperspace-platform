import type { ChargeDto, DocumentQuoteDto } from "@/lib/service/HsService"
import type { SaleDocument } from "@/components/form/document"
import { formatSum } from "@/lib/format"

type Amounts = Pick<ChargeDto, "amountHt" | "vat">

/** With VAT and without the timbre, from what the API says each line is. Only tells which documents fit: the price shown is the server's. */
export const totalOf = (charges: Amounts[]) => Math.round(charges.reduce((sum, { amountHt, vat }) => sum + amountHt + vat, 0) * 1000) / 1000

/** The server's totals for a document as the summary shows them. Nothing is worked out here. */
export function documentTotals({ lineCount, totalHt, totalVat, stampDuty, totalTtc }: DocumentQuoteDto) {
  return {
    lines: [
      { label: `${lineCount} ${lineCount === 1 ? "charge" : "charges"}`, amount: formatSum(totalHt) },
      { label: "VAT", amount: formatSum(totalVat) },
      ...(stampDuty > 0 ? [{ label: "Timbre fiscal", amount: formatSum(stampDuty) }] : []),
    ],
    totalLabel: totalTtc < 0 ? "To give back" : "To pay",
    total: formatSum(Math.abs(totalTtc)),
  }
}

type Line = Amounts & Pick<ChargeDto, "reversesKind" | "description" | "bookingId" | "kind">

const refundKinds = (charges: Pick<ChargeDto, "reversesKind">[]) => new Set(charges.flatMap(({ reversesKind }) => reversesKind ?? []))
const notOfTicket = <T extends Pick<ChargeDto, "reversesKind">>(charges: T[]) => charges.filter(({ reversesKind }) => reversesKind !== "ticket")

/**
 * What the lines come to, and zero when there is nothing to pay: VAT is rounded line by line, which can leave 0.001
 * of each over. A receipt that gives money back is checked by the API to the last 0.001, so there nothing is left out.
 */
export function totalToPay(charges: (Amounts & Pick<ChargeDto, "reversesKind">)[]): number {
  const total = totalOf(charges)
  const beforeVat = Math.round(charges.reduce((sum, { amountHt }) => sum + amountHt, 0) * 1000)
  const onlyRounding = beforeVat === 0 && Math.abs(Math.round(total * 1000)) <= charges.length
  return onlyRounding && !refundKinds(charges).has("ticket") ? 0 : total
}

/** The API's rule: a ticket never gives back more than its lines take back from tickets. */
const paysTooMuchBack = (charges: (Amounts & Pick<ChargeDto, "reversesKind">)[]) =>
  totalOf(charges) < 0 && totalOf(notOfTicket(charges)) < 0

/** The documents these lines cannot go on: a refund follows the kind its sale was on. */
export function unfitDocuments(charges: (Amounts & Pick<ChargeDto, "reversesKind">)[]): SaleDocument[] {
  const kinds = refundKinds(charges)
  // Two kinds fit nowhere: `selectionProblem` says so.
  if (kinds.size > 1) return []
  const unfit: SaleDocument[] = []
  if (kinds.has("ticket")) unfit.push("invoice")
  if (kinds.has("invoice") || paysTooMuchBack(charges)) unfit.push("ticket")
  return unfit
}

function named(charges: Line[]) {
  const names = [...new Set(charges.map(({ description }) => `“${description}”`))]
  return { names, list: names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] }
}

/** Which lines to untick, and where they go instead. */
function untick(charges: Line[], document: "a document" | "an invoice"): string {
  const { names, list } = named(charges)
  return names.length > 1
    ? `Untick ${list} and bill them on ${document} of their own.`
    : `Untick ${list} and bill it on ${document} of its own.`
}

/** The API's rule: what a booking gives back goes on one ticket, or a line left out would pay too much. */
function leftOut(charges: Line[], waiting: Line[]): Line[] {
  const bookings = new Set(charges.filter(isRefund).flatMap(({ bookingId }) => bookingId ?? []))
  return waiting.filter((line) => line.reversesKind === "ticket" && line.bookingId && bookings.has(line.bookingId) && !charges.includes(line))
}

/** Why these lines cannot be saved together, and what to tick or untick, or null. */
export function selectionProblem(
  charges: Line[],
  { document, waiting }: { document?: SaleDocument; /** All lines of the list, ticked or not. */ waiting: Line[] } = { waiting: [] },
): string | null {
  const kinds = refundKinds(charges)
  if (kinds.size > 1) {
    return `These refunds cannot go on one document. ${untick(charges.filter(({ reversesKind }) => reversesKind === "invoice"), "an invoice")}`
  }
  const missing = document === "ticket" ? leftOut(charges, waiting) : []
  if (missing.length > 0) return `What a booking gives back goes on one receipt. Tick ${named(missing).list} too.`
  if (!kinds.has("ticket")) return null
  const others = notOfTicket(charges)
  if (paysTooMuchBack(charges)) {
    return `A receipt only gives back what was paid on a receipt. ${untick(others.filter(({ amountHt }) => amountHt < 0), "an invoice")}`
  }
  if (totalOf(charges) !== 0) return null
  const sales = others.filter(({ amountHt }) => amountHt > 0)
  return `The refund of a receipt goes on a receipt, which cannot be zero. ${sales.length > 0 ? untick(sales, "a document") : "Tick or untick a charge."}`
}

/** A discount is below zero too, but it takes nothing back. */
const isRefund = ({ reversesKind, amountHt, kind }: Pick<ChargeDto, "reversesKind" | "amountHt" | "kind">) => Boolean(reversesKind) || (amountHt < 0 && kind !== "discount")

/**
 * The ticked ids after one box changed. A refund brings the other waiting lines
 * of its booking along: without the sale line it would give back too much.
 */
export function tickCharge(charges: ChargeDto[], tickedIds: string[], id: string, ticked: boolean): string[] {
  if (!ticked) return tickedIds.filter((other) => other !== id)
  const charge = charges.find((line) => line.id === id)
  const together = charge?.bookingId && isRefund(charge) ? charges.filter(({ bookingId }) => bookingId === charge.bookingId) : []
  return [...new Set([...tickedIds, id, ...together.map((line) => line.id)])]
}
