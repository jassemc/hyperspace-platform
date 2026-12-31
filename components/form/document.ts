import { REFUND_METHODS, type RefundMethod } from "@/app/billing/invoices/payment-methods"

/** What a sale is billed with: nothing yet, an invoice, or a ticket (till receipt). */
export type SaleDocument = "later" | "invoice" | "ticket"

/** How it is paid at the desk. Empty while it is not paid yet. */
export type DeskMethod = RefundMethod | ""

/** A certificate for tax withheld comes with an invoice paid later, not at the desk. */
export const DESK_METHODS = REFUND_METHODS

/** The documents a sale can have. A ticket is for a person only, and never over nothing. */
export function documentsFor({
  customer,
  total,
  later,
}: {
  customer: "person" | "company" | null
  /** With VAT and without the timbre. Below zero for a refund. */
  total: number
  /** The form can leave the billing for another day. */
  later: boolean
}): SaleDocument[] {
  const ticket = customer === "person" && Math.round(total * 1000) !== 0
  return [...(later ? ["later" as const] : []), "invoice", ...(ticket ? ["ticket" as const] : [])]
}

/** Students seldom need an invoice, so they start on a ticket. */
export function startDocument(offered: SaleDocument[], student: boolean): SaleDocument {
  if (student && offered.includes("ticket")) return "ticket"
  if (offered.includes("later")) return "later"
  return offered.includes("invoice") ? "invoice" : (offered[0] ?? "invoice")
}

/**
 * The document of the form now. `picked` is what was chosen by hand, or null:
 * keep only that in state, so a late student answer never overrides it.
 */
export const currentDocument = (picked: SaleDocument | null, offered: SaleDocument[], student: boolean): SaleDocument =>
  picked && offered.includes(picked) ? picked : startDocument(offered, student)

/** How it is paid now. Only an invoice can stay unpaid, so "not paid yet" gives way to cash. */
export const methodFor = (method: DeskMethod, document: SaleDocument, unpaidAllowed: boolean): DeskMethod =>
  method === "" && !(document === "invoice" && unpaidAllowed) ? "cash" : method

/** What was answered by hand about the document of one payer. */
export interface DocumentAnswers {
  payerId?: string
  picked: SaleDocument | null
  method: DeskMethod
  reference: string
}

export const startAnswers = (payerId?: string): DocumentAnswers => ({ payerId, picked: null, method: "cash", reference: "" })

/** Another payer starts again. By id: the name of a new person changes with each letter typed. */
export const answersFor = (answers: DocumentAnswers, payerId?: string): DocumentAnswers =>
  answers.payerId === payerId ? answers : startAnswers(payerId)

/** Only an invoice can wait for its money, so "not paid yet" chooses it: a late student answer must not make it a paid ticket. */
export const withMethod = (answers: DocumentAnswers, method: DeskMethod): DocumentAnswers => ({
  ...answers,
  method,
  picked: method === "" ? "invoice" : answers.picked,
})

/** For a summary, e.g. "Ticket, bank transfer". `paidBy` is null when there is nothing to pay. */
export function documentText(document: SaleDocument, paidBy: DeskMethod | null): string {
  if (document === "later") return "Later"
  if (paidBy === null) return "Invoice"
  const paid = DESK_METHODS.find(({ value }) => value === paidBy)?.label.toLowerCase() ?? "not paid yet"
  return `${document === "ticket" ? "Ticket" : "Invoice"}, ${paid}`
}

/** Said beside the total when saving records the money, e.g. "Ticket, cash. Recorded as paid now." Null when it does not. */
export const paidNowText = (document: SaleDocument, paidBy: DeskMethod | null, refund = false): string | null =>
  document === "later" || !paidBy ? null : `${documentText(document, paidBy)}. Recorded as ${refund ? "given back" : "paid"} now.`
