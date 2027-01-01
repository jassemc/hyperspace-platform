import { REFUND_METHODS, type RefundMethod } from "@/app/billing/invoices/payment-methods"

/** What a sale is billed with: nothing yet, an invoice, or a ticket, which staff call a receipt. */
export type SaleDocument = "later" | "invoice" | "ticket"

/** How it is paid at the desk. Empty while it is not paid yet. */
export type DeskMethod = RefundMethod | ""

/** A certificate for tax withheld comes with an invoice paid later, not at the desk. */
export const DESK_METHODS = REFUND_METHODS

/** The documents a sale can have, whoever pays. A ticket is never over nothing. */
export function documentsFor({
  total,
  later,
}: {
  /** Zero when there is nothing to pay. Without the timbre. Below zero for a refund, null while it is not known. */
  total: number | null
  /** The form can leave the billing for another day. */
  later: boolean
}): SaleDocument[] {
  const ticket = total === null || Math.round(total * 1000) !== 0
  return [...(later ? ["later" as const] : []), "invoice", ...(ticket ? ["ticket" as const] : [])]
}

/** The same start for everybody: staff choose the ticket, nothing about the customer does. */
export function startDocument(offered: SaleDocument[]): SaleDocument {
  if (offered.includes("later")) return "later"
  return offered.includes("invoice") ? "invoice" : (offered[0] ?? "invoice")
}

/**
 * The document of the form now. `picked` is what was chosen by hand, or null.
 */
export const currentDocument = (picked: SaleDocument | null, offered: SaleDocument[]): SaleDocument =>
  picked && offered.includes(picked) ? picked : startDocument(offered)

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

/** Another payer starts again, the first one keeps what was answered. By id: the name of a new person changes with each letter typed. */
export const answersFor = (answers: DocumentAnswers, payerId?: string): DocumentAnswers => {
  if (answers.payerId === payerId) return answers
  return answers.payerId ? startAnswers(payerId) : { ...answers, payerId }
}

/** Only an invoice can wait for its money, so "not paid yet" chooses it. */
export const withMethod = (answers: DocumentAnswers, method: DeskMethod): DocumentAnswers => ({
  ...answers,
  method,
  picked: method === "" ? "invoice" : answers.picked,
})

/** Said in place of the document and the payment of a sale that comes to zero. */
export const NOTHING_TO_PAY = "Nothing to pay, so there is no invoice."

/** For a summary, e.g. "Receipt, bank transfer". `paidBy` is null when there is nothing to pay. */
export function documentText(document: SaleDocument, paidBy: DeskMethod | null): string {
  if (document === "later") return "Later"
  if (paidBy === null) return "Invoice"
  const paid = DESK_METHODS.find(({ value }) => value === paidBy)?.label.toLowerCase() ?? "not paid yet"
  return `${document === "ticket" ? "Receipt" : "Invoice"}, ${paid}`
}

/** Said beside the total when saving records the money, e.g. "Receipt, cash. Recorded as paid now." Null when it does not. */
export const paidNowText = (document: SaleDocument, paidBy: DeskMethod | null, refund = false): string | null =>
  document === "later" || !paidBy ? null : `${documentText(document, paidBy)}. Recorded as ${refund ? "given back" : "paid"} now.`
