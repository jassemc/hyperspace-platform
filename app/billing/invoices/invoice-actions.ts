import type { StaffRole } from "@/lib/auth/staff-role"
import type { InvoiceDto } from "@/lib/service/HsService"
import { canRecordPayment, canRecordRefund, canVoid, isCreditNote } from "./credit-note"

export type InvoiceAction = "pay" | "refund" | "download" | "issue" | "discard" | "void" | "refund-ticket" | "to-invoice" | "to-ticket"

type Standing = Pick<InvoiceDto, "kind" | "companyId" | "replacedBy" | "status" | "totalTtc" | "paid" | "refunded" | "takenBack">

/** The API refuses to switch or refund a document once a line takes something of it back. */
const untouched = ({ takenBack }: Standing): boolean => !(takenBack.total > 0)

/**
 * A ticket is a person's and paid at once, so only an unpaid sale to one can become it.
 * It voids a sent invoice, which the API leaves to an administrator.
 */
const canBecomeTicket = (invoice: Standing, role: StaffRole | null): boolean => {
  const { status, companyId, totalTtc, paid } = invoice
  return !companyId && totalTtc > 0 && !(paid > 0) && untouched(invoice) && (status === "draft" || (status === "sent" && role === "admin"))
}

/**
 * What can be done with an invoice or a ticket, for its menu in a list and for its own page.
 * A draft has no number yet: it is issued, switched or discarded. It has no PDF either.
 * The API lets only an administrator void, so nobody else is offered it; a role that
 * could not be read counts as staff.
 */
export function invoiceActions(invoice: Standing, role: StaffRole | null): InvoiceAction[] {
  if (invoice.kind === "ticket") {
    const stands = invoice.status === "paid" && !invoice.replacedBy && !isCreditNote(invoice) && untouched(invoice)
    return stands ? ["refund-ticket", "to-invoice", "download"] : ["download"]
  }
  const toTicket: InvoiceAction[] = canBecomeTicket(invoice, role) ? ["to-ticket"] : []
  if (invoice.status === "draft") return ["issue", ...toTicket, "discard"]
  const offered: InvoiceAction[] = []
  if (canRecordPayment(invoice)) offered.push("pay")
  if (canRecordRefund(invoice)) offered.push("refund")
  offered.push(...toTicket, "download")
  if (role === "admin" && canVoid(invoice)) offered.push("void")
  return offered
}

/** Set on an invoice the automatic renewal prepared, and kept once it is issued. */
export const autoRenewalTag = ({ autoRenewal }: Pick<InvoiceDto, "autoRenewal">): string | null =>
  autoRenewal ? "Automatic renewal" : null

/** A draft has no number to be called by. */
export const invoiceTitle = ({ number }: Pick<InvoiceDto, "number">): string => number ?? "Draft invoice"

export const ISSUE_WORDS = "It gets its number and today's date. After that it can no longer be changed."

/** What discarding a draft means, before staff confirm it. */
export function discardWords({ autoRenewal }: Pick<InvoiceDto, "autoRenewal">): string {
  const lines = "Its lines go back to the uninvoiced charges."
  return autoRenewal
    ? `${lines} The renewal itself stays: the membership keeps its new month, and these lines still have to be invoiced.`
    : lines
}

/** The API's refusals for issuing or discarding a draft, in the UI's words. */
export const DRAFT_PROBLEMS: Record<string, string> = {
  business_settings_incomplete:
    "The details of your business are not complete, so no invoice can be issued yet. An administrator fills in the legal name, tax number and address in Settings, Business.",
  invoice_not_draft: "This invoice is no longer a draft. Reload to see how it stands.",
  no_charges_to_invoice: "This draft has no lines left, so it cannot be issued. Discard it instead.",
}

/** Where a refusal is put right, when that is a page of the app. */
export const DRAFT_PROBLEM_LINKS: Record<string, { href: string; label: string }> = {
  business_settings_incomplete: { href: "/settings/business", label: "Open Settings, Business" },
}

/** A refused issue or discard as a sentence, with the page that puts it right. */
export function draftProblem(
  result: { problemType?: string; error?: string },
  fallback: string,
): { message: string; link?: { href: string; label: string } } {
  const type = result.problemType ?? ""
  return { message: DRAFT_PROBLEMS[type] ?? result.error ?? fallback, link: DRAFT_PROBLEM_LINKS[type] }
}
