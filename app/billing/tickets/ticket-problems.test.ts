import { describe, expect, it } from "vitest"
import { REFUND_TICKET_PROBLEMS, TO_INVOICE_PROBLEMS, TO_TICKET_PROBLEMS } from "./ticket-problems"

const CODES = {
  refund: [REFUND_TICKET_PROBLEMS, ["not_a_ticket", "ticket_not_refundable", "document_replaced", "document_already_reversed", "invoice_not_found", "business_settings_incomplete"]],
  "to-invoice": [TO_INVOICE_PROBLEMS, ["not_a_ticket", "ticket_not_switchable", "document_replaced", "document_already_reversed", "refund_document_mismatch", "stamp_method_required", "member_not_found", "company_not_found", "invoice_not_found", "business_settings_incomplete"]],
  "to-ticket": [TO_TICKET_PROBLEMS, ["already_a_ticket", "document_replaced", "invoice_already_void", "invoice_has_payments", "ticket_total_zero", "booking_not_billable", "document_already_reversed", "refund_document_mismatch", "refund_lines_incomplete", "switch_admin_only", "invoice_not_found", "business_settings_incomplete"]],
} as const

describe.each(Object.entries(CODES))("the refusals of %s", (_, [problems, codes]) => {
  it.each(codes)("has plain words for %s", (code) => {
    expect((problems as Record<string, string>)[code]).toMatch(/^[A-Z][^_]*\.$/)
  })
})

it("names the lines a draft is missing as the list of charges marks them", () => {
  expect(TO_TICKET_PROBLEMS.refund_lines_incomplete).toContain("Refund, goes on a receipt")
})

describe("something was already given back or changed", () => {
  it.each(["document_already_reversed", "refund_document_mismatch"])("says for %s that the document stays what it is", (code) => {
    expect(TO_INVOICE_PROBLEMS[code]).toMatch(/already given back or changed.*stays a receipt/)
    expect(TO_TICKET_PROBLEMS[code]).toMatch(/already given back or changed.*stays an invoice/)
  })
})
