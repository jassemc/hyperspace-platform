import type { ChargeDto } from "@/lib/service/HsService"
import type { SaleDocument } from "@/components/form/document"
import { formatSum } from "@/lib/format"

type Amounts = Pick<ChargeDto, "amountHt" | "vat">

/** With VAT and without the timbre, rounded so that lines that cancel out are exactly 0. */
export const totalOf = (charges: Amounts[]) => Math.round(charges.reduce((sum, { amountHt, vat }) => sum + amountHt + vat, 0) * 1000) / 1000

/**
 * What the document will come to. Like the API, an invoice gets a timbre only when
 * there is something to pay. A ticket never has one: give it a `stampDuty` of 0.
 */
export function invoiceTotals(charges: Amounts[], stampDuty: number) {
  const net = charges.reduce((sum, { amountHt }) => sum + amountHt, 0)
  const vat = charges.reduce((sum, charge) => sum + charge.vat, 0)
  const timbre = totalOf(charges) > 0 ? stampDuty : 0
  return {
    lines: [
      { label: `${charges.length} ${charges.length === 1 ? "charge" : "charges"}`, amount: formatSum(net) },
      { label: "VAT", amount: formatSum(vat) },
      ...(timbre > 0 ? [{ label: "Timbre fiscal", amount: formatSum(timbre) }] : []),
    ],
    total: formatSum(net + vat + timbre),
  }
}

const refundKinds = (charges: Pick<ChargeDto, "reversesKind">[]) => new Set(charges.flatMap(({ reversesKind }) => reversesKind ?? []))

/** The document these lines cannot go on: a refund follows the kind its sale was on. */
export function unfitDocuments(charges: Pick<ChargeDto, "reversesKind">[]): SaleDocument[] {
  const kinds = refundKinds(charges)
  if (kinds.size !== 1) return []
  return kinds.has("ticket") ? ["invoice"] : ["ticket"]
}

/** Why these lines fit on no document together, or null. */
export function selectionProblem(charges: (Amounts & Pick<ChargeDto, "reversesKind">)[]): string | null {
  const kinds = refundKinds(charges)
  if (kinds.size > 1) return "Bill these refunds separately: one belongs to a ticket, the other to an invoice."
  return kinds.has("ticket") && totalOf(charges) === 0 ? "A ticket cannot be zero. Tick or untick a charge." : null
}

/** A discount is below zero too, but it takes nothing back. */
const isRefund = ({ reversesKind, amountHt, kind }: ChargeDto) => Boolean(reversesKind) || (amountHt < 0 && kind !== "discount")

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
