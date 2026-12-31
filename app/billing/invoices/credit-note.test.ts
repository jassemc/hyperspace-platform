import { describe, expect, it } from "vitest"
import {
  canRecordPayment,
  canRecordRefund,
  canVoid,
  creditNoteWords,
  customerLabel,
  invoiceStatusLabel,
  invoiceStatusTag,
  isCreditNote,
  owedBack,
  REFUND_PROBLEMS,
  refundAmountProblem,
  refundPaidAt,
  VOID_PROBLEMS,
} from "./credit-note"

const nothing = { total: 0, waiting: 0 }
const invoice = { kind: "invoice", takenBack: nothing, status: "sent", totalTtc: 238, paid: 0, refunded: 0, dueAt: "2027-01-15", replacedBy: null } as const
const creditNote = { kind: "invoice", takenBack: nothing, status: "sent", totalTtc: -47.6, paid: 0, refunded: 0, dueAt: "2026-12-28", replacedBy: null } as const
const today = "2026-12-30"

describe("owedBack", () => {
  it("is what a credit note comes to, less what was already given back", () => {
    expect(owedBack(creditNote)).toBe(47.6)
    expect(owedBack({ ...creditNote, refunded: 20 })).toBe(27.6)
    expect(owedBack({ ...creditNote, refunded: 47.6 })).toBe(0)
  })

  it("does not leak floating point noise into the refund form", () => {
    expect(owedBack({ totalTtc: -0.3, refunded: 0.1 })).toBe(0.2)
  })

  it("is nothing on an invoice the customer pays", () => {
    expect(owedBack(invoice)).toBe(0)
    expect(isCreditNote(invoice)).toBe(false)
    expect(isCreditNote(creditNote)).toBe(true)
  })
})

describe("what an invoice offers", () => {
  it("is a refund on an issued credit note that is not fully given back, never a payment", () => {
    expect(canRecordRefund(creditNote)).toBe(true)
    expect(canRecordPayment(creditNote)).toBe(false)
    expect(canRecordRefund({ ...creditNote, refunded: 20 })).toBe(true)
  })

  it("is a payment on an issued invoice with something left to pay, never a refund", () => {
    expect(canRecordPayment(invoice)).toBe(true)
    expect(canRecordRefund(invoice)).toBe(false)
    expect(canRecordPayment({ ...invoice, paid: 238, status: "paid" })).toBe(false)
  })

  it.each(["draft", "void", "paid"] as const)("is neither on a %s credit note", (status) => {
    const refunded = status === "paid" ? 47.6 : 0
    expect(canRecordRefund({ ...creditNote, status, refunded })).toBe(false)
    expect(canRecordPayment({ ...creditNote, status, refunded })).toBe(false)
  })

  it("keeps an invoice with a payment on it from being voided", () => {
    expect(canVoid({ ...invoice, paid: 10 })).toBe(false)
  })

  it("keeps a credit note with a refund on it from being voided", () => {
    expect(canVoid(creditNote)).toBe(true)
    expect(canVoid(invoice)).toBe(true)
    expect(canVoid({ ...creditNote, refunded: 20 })).toBe(false)
    expect(canVoid({ ...invoice, status: "paid" })).toBe(false)
    expect(canVoid({ ...invoice, status: "void" })).toBe(false)
    expect(canVoid({ ...invoice, status: "draft" })).toBe(false)
  })
})

describe("invoiceStatusTag", () => {
  it("reads Refunded, not Paid, on a credit note that was given back in full", () => {
    const refunded = { ...creditNote, status: "paid", refunded: 47.6 } as const
    const paid = { ...invoice, status: "paid", paid: 238 } as const
    expect(invoiceStatusTag(refunded, today)).toEqual({ label: "Refunded", tone: "good" })
    expect(invoiceStatusTag(paid, today)).toEqual({ label: "Paid", tone: "good" })
  })

  it("is never overdue on a credit note, which nobody has to pay", () => {
    expect(invoiceStatusTag(creditNote, today)).toEqual({ label: "Sent", tone: "coming" })
    expect(invoiceStatusTag({ ...invoice, dueAt: "2026-12-28" }, today)).toEqual({ label: "Overdue", tone: "bad" })
    expect(invoiceStatusTag(invoice, today)).toEqual({ label: "Sent", tone: "coming" })
  })

  it("keeps Void and Draft as they are", () => {
    expect(invoiceStatusTag({ ...creditNote, status: "void" }, today).label).toBe("Void")
    expect(invoiceStatusTag({ ...creditNote, status: "draft" }, today).label).toBe("Draft")
  })
})

describe("a replaced document", () => {
  const replaced = { ...invoice, status: "void", replacedBy: { id: "i-2", number: "HS-2027-0042", issuedAt: "2027-01-06" } } as const

  it("reads Replaced, not Void: the sale still stands", () => {
    expect(invoiceStatusLabel(replaced)).toBe("Replaced")
    expect(invoiceStatusTag(replaced, today)).toEqual({ label: "Replaced", tone: "off" })
  })
})

describe("customerLabel", () => {
  it("says what the document is and whose", () => {
    expect(customerLabel({ kind: "invoice", totalTtc: 238 })).toBe("Billed to")
    expect(customerLabel({ kind: "invoice", totalTtc: -47.6 })).toBe("Credit note for")
    expect(customerLabel({ kind: "ticket", totalTtc: 119 })).toBe("Receipt for")
    expect(customerLabel({ kind: "ticket", totalTtc: -119 })).toBe("Refund receipt for")
  })
})

describe("creditNoteWords", () => {
  it("says what was given back and what is still owed", () => {
    expect(creditNoteWords(creditNote)).toBe("Credit note, 47.6 TND to give back")
    expect(creditNoteWords({ ...creditNote, refunded: 20 })).toBe("Credit note, 20 TND refunded, 27.6 TND to give back")
    expect(creditNoteWords({ ...creditNote, status: "paid", refunded: 47.6 })).toBe("Credit note, 47.6 TND refunded")
  })

  it("owes nothing once it is void", () => {
    expect(creditNoteWords({ ...creditNote, status: "void" })).toBe("Credit note")
  })
})

describe("refundAmountProblem", () => {
  it("wants an amount above zero", () => {
    expect(refundAmountProblem("", 47.6)).toBe("Type an amount above 0.")
    expect(refundAmountProblem("0", 47.6)).toBe("Type an amount above 0.")
    expect(refundAmountProblem("-5", 47.6)).toBe("Type an amount above 0.")
    expect(refundAmountProblem("abc", 47.6)).toBe("Type an amount above 0.")
  })

  it("takes a part or all of what is owed back, and nothing above it", () => {
    expect(refundAmountProblem("20", 47.6)).toBeNull()
    expect(refundAmountProblem("47.6", 47.6)).toBeNull()
    expect(refundAmountProblem("47.601", 47.6)).toBe("Only 47.6 TND is left to give back.")
  })
})

describe("refundPaidAt", () => {
  it("is now for today, and the start of the day in Tunis for an earlier one", () => {
    expect(refundPaidAt(today, today)).toBeUndefined()
    expect(refundPaidAt("", today)).toBeUndefined()
    expect(refundPaidAt("2026-12-29", today)).toBe("2026-12-28T23:00:00.000Z")
  })
})

describe("the API's refusals", () => {
  it.each(["invoice_not_issued", "invoice_void", "credit_note_already_refunded", "invoice_not_refundable", "refund_exceeds_balance"])(
    "has plain words for %s",
    (code) => expect(REFUND_PROBLEMS[code]).toMatch(/^[A-Z].*\.$/),
  )

  it("has plain words for a credit note that cannot be voided", () => {
    expect(VOID_PROBLEMS.invoice_has_refunds).toMatch(/refund/)
  })

  it("points to a credit note when a payment stands in the way of a void", () => {
    expect(VOID_PROBLEMS.invoice_has_payments).toBe("This invoice has a payment on it, so it cannot be voided. Make a credit note instead.")
  })

  it.each(["invoice_already_void", "invoice_not_issued"])("has plain words for a void refused with %s", (code) =>
    expect(VOID_PROBLEMS[code]).toMatch(/^[A-Z].*\.$/),
  )
})

describe("a ticket of which something was taken back", () => {
  const ticket = { ...invoice, kind: "ticket", status: "paid", totalTtc: 119 } as const
  const tag = (total: number, waiting: number) => invoiceStatusTag({ ...ticket, takenBack: { total, waiting } }, today)

  it("reads Refunded when all of it was given back, Partly refunded when less was", () => {
    expect(tag(119, 0)).toEqual({ label: "Refunded", tone: "good" })
    expect(tag(20, 0)).toEqual({ label: "Partly refunded", tone: "good" })
    expect(tag(0, 0)).toEqual({ label: "Paid", tone: "good" })
  })

  it("reads Refund waiting while any of it is still to bill", () => {
    expect(tag(119, 119)).toEqual({ label: "Refund waiting", tone: "waiting" })
    expect(tag(119, 20)).toEqual({ label: "Refund waiting", tone: "waiting" })
  })

  it("changes nothing on a refund ticket, a replaced ticket or an invoice", () => {
    const takenBack = { total: 119, waiting: 119 }
    expect(invoiceStatusTag({ ...ticket, totalTtc: -119, takenBack }, today).label).toBe("Refunded")
    const replacedBy = { id: "i-2", number: "HS-2027-0042", issuedAt: "2027-01-06" }
    expect(invoiceStatusTag({ ...ticket, status: "void", replacedBy, takenBack }, today).label).toBe("Replaced")
    expect(invoiceStatusTag({ ...invoice, status: "paid", takenBack }, today).label).toBe("Paid")
  })
})
