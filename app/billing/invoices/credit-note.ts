import type { StatusTone } from "@/components/status-tag"
import { dueWords } from "@/components/record/account"
import { formatSum } from "@/lib/format"
import type { InvoiceDto } from "@/lib/service/HsService"
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_TONES } from "./invoice-status"
import { leftToPay } from "./left-to-pay"
import { paidAtOf } from "./payment-methods"

type Money = Pick<InvoiceDto, "status" | "totalTtc" | "paid" | "refunded">

/** A credit note is an invoice with a negative total: the space owes the customer. */
export const isCreditNote = ({ totalTtc }: Pick<InvoiceDto, "totalTtc">): boolean => totalTtc < 0

/** What is still to give back on a credit note. Nothing on an invoice the customer pays. */
export function owedBack({ totalTtc, refunded }: Pick<InvoiceDto, "totalTtc" | "refunded">): number {
  return Math.max(0, Math.round((-totalTtc - refunded) * 1000) / 1000)
}

/** Money comes in on an issued invoice only. A credit note never takes a payment. */
export const canRecordPayment = (invoice: Money): boolean =>
  invoice.status === "sent" && !isCreditNote(invoice) && leftToPay(invoice) > 0

/** Money goes back on an issued credit note only, until all of it is given back. */
export const canRecordRefund = (invoice: Money): boolean =>
  invoice.status === "sent" && isCreditNote(invoice) && owedBack(invoice) > 0

/** Only an issued invoice is voided; a draft is discarded. One that took or gave back money stays: a credit note corrects it. */
export const canVoid = ({ status, paid, refunded }: Pick<InvoiceDto, "status" | "paid" | "refunded">): boolean =>
  status === "sent" && !(paid > 0) && !(refunded > 0)

type Standing = Pick<InvoiceDto, "kind" | "status" | "totalTtc" | "replacedBy" | "takenBack">

/** How a ticket stands of which something was taken back; null for any other document. */
function takenBackTag({ kind, totalTtc, replacedBy, takenBack }: Standing): { label: string; tone: StatusTone } | null {
  if (kind !== "ticket" || totalTtc < 0 || replacedBy || !(takenBack.total > 0)) return null
  if (takenBack.waiting !== 0) return { label: "Refund waiting", tone: "waiting" }
  return { label: takenBack.total >= totalTtc ? "Refunded" : "Partly refunded", tone: "good" }
}

/** The status in a word. The API calls a credit note given back in full "paid". */
export function invoiceStatusLabel(invoice: Standing): string {
  if (invoice.replacedBy) return "Replaced"
  const takenBack = takenBackTag(invoice)
  if (takenBack) return takenBack.label
  return isCreditNote(invoice) && invoice.status === "paid" ? "Refunded" : (INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status)
}

/** A replaced document is void for the API, but nothing went wrong: the sale is on the new one. */
export const invoiceStatusTone = (invoice: Standing): StatusTone =>
  invoice.replacedBy ? "off" : (takenBackTag(invoice)?.tone ?? INVOICE_STATUS_TONES[invoice.status] ?? "off")

/** What stands before the customer's name. */
export function customerLabel(invoice: Pick<InvoiceDto, "kind" | "totalTtc">): string {
  if (invoice.kind === "ticket") return isCreditNote(invoice) ? "Refund receipt for" : "Receipt for"
  return isCreditNote(invoice) ? "Credit note for" : "Billed to"
}

/** How an invoice stands, as its tag in a list. Only an invoice the customer pays can be overdue. */
export function invoiceStatusTag(
  invoice: Standing & Pick<InvoiceDto, "dueAt">,
  today: string,
): { label: string; tone: StatusTone } {
  if (invoice.totalTtc > 0 && dueWords(invoice, today).late) return { label: "Overdue", tone: "bad" }
  return { label: invoiceStatusLabel(invoice), tone: invoiceStatusTone(invoice) }
}

/** A credit note in a line of a customer's page, where an invoice says when it is due. */
export function creditNoteWords(invoice: Money): string {
  const owed = invoice.status === "sent" ? owedBack(invoice) : 0
  return [
    "Credit note",
    invoice.refunded > 0 && `${formatSum(invoice.refunded)} refunded`,
    owed > 0 && `${formatSum(owed)} to give back`,
  ]
    .filter(Boolean)
    .join(", ")
}

/** What is wrong with a typed refund; null when it can be recorded. */
export function refundAmountProblem(typed: string, owed: number): string | null {
  const amount = Number(typed)
  if (typed.trim() === "" || !(amount > 0)) return "Type an amount above 0."
  return Math.round((owed - amount) * 1000) < 0 ? `Only ${formatSum(owed)} is left to give back.` : null
}

/** When the money was handed over, for the API. Undefined means now, which is right for today. */
export const refundPaidAt = (day: string, today: string): string | undefined =>
  day && day !== today ? paidAtOf({ certificateDay: day }) : undefined

/** The API's refusals for a refund, in the UI's words. */
export const REFUND_PROBLEMS: Record<string, string> = {
  invoice_not_issued: "Issue this credit note before recording a refund on it.",
  invoice_void: "This credit note was voided; no refund can be recorded on it.",
  credit_note_already_refunded: "This credit note is already fully refunded.",
  invoice_not_refundable: "A refund can only be recorded on a credit note.",
  refund_exceeds_balance: "This is more than what is left to give back. Reload to see the current amount.",
}

/** The API's refusals for voiding, in the UI's words. */
export const VOID_PROBLEMS: Record<string, string> = {
  invoice_has_refunds: "This credit note has a refund recorded on it, so it cannot be voided.",
  invoice_has_payments: "This invoice has a payment on it, so it cannot be voided. Make a credit note instead.",
  invoice_already_void: "This invoice is already void. Reload to see how it stands.",
  invoice_not_issued: "A draft is discarded, not voided.",
}
