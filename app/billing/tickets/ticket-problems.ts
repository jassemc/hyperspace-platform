const SETTINGS =
  "The details of your business are not complete, so no new document can be made yet. An administrator fills in the legal name, tax number and address in Settings, Business."

const GONE = "This document no longer exists. Reload the list."

/** Refusals that prove the page behind is out of date. */
export const OUT_OF_DATE = ["document_replaced", "document_already_reversed", "invoice_already_void", "already_a_ticket", "invoice_has_payments", "invoice_not_found"]

/** Met after a booking on it was moved or cancelled, or after an earlier refund. */
const changed = (document: "ticket" | "invoice") =>
  `Part of this ${document === "ticket" ? "receipt" : "invoice"} was already given back or changed, so it stays ${document === "ticket" ? "a receipt" : "an invoice"}.`

/** The API's refusals for refunding a ticket, in the UI's words. */
export const REFUND_TICKET_PROBLEMS: Record<string, string> = {
  not_a_ticket: "This is an invoice, not a receipt. Give its money back with a credit note.",
  ticket_not_refundable: "This is a refund receipt already, so there is nothing to give back on it.",
  document_replaced: "An invoice replaced this receipt. Reload the page and open the invoice.",
  document_already_reversed:
    "This receipt was already refunded, or a part of it was given back or changed, so it cannot be refunded as a whole. Look at the charges and documents of this customer for what is still to give back.",
  invoice_not_found: GONE,
  business_settings_incomplete: SETTINGS,
}

/** The API's refusals for switching a ticket to an invoice, in the UI's words. */
export const TO_INVOICE_PROBLEMS: Record<string, string> = {
  not_a_ticket: "This is an invoice already. Reload to see how it stands.",
  ticket_not_switchable: "A refund receipt cannot become an invoice.",
  document_replaced: "An invoice replaced this receipt already. Reload the page and open the invoice.",
  document_already_reversed: changed("ticket"),
  refund_document_mismatch: changed("ticket"),
  stamp_method_required: "This invoice needs a timbre. Choose how it is paid. If you are not asked, reload the page and try again.",
  member_not_found: "The person on this receipt could not be found, so it stays a receipt.",
  company_not_found: "The company on this receipt could not be found, so it stays a receipt.",
  invoice_not_found: GONE,
  business_settings_incomplete: SETTINGS,
}

/** The API's refusals for switching an invoice or a draft to a ticket, in the UI's words. */
export const TO_TICKET_PROBLEMS: Record<string, string> = {
  already_a_ticket: "This is a receipt already. Reload to see how it stands.",
  document_replaced: "Another document replaced this invoice already. Reload the page and open it.",
  invoice_already_void: "This invoice was voided or replaced. Reload to see how it stands.",
  invoice_has_payments: "A payment is recorded on this invoice, so it stays an invoice.",
  ticket_total_zero: "Only an invoice with a total above 0 can become a receipt.",
  booking_not_billable: "A booking on this invoice is cancelled or not confirmed yet, so it cannot go on a receipt. Look at the booking first.",
  document_already_reversed: changed("invoice"),
  refund_document_mismatch: changed("invoice"),
  refund_lines_incomplete:
    'A line of the same booking is missing here, and what a cancelled booking gives back goes on one receipt. Discard this draft, then make a receipt with every line of that booking marked "Refund, goes on a receipt".',
  switch_admin_only: "Only an administrator can switch an invoice that was sent. Ask one to do it.",
  invoice_not_found: GONE,
  business_settings_incomplete: SETTINGS,
}
