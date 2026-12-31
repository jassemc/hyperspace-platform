import { describe, expect, it } from "vitest"
import type { ChargeDto } from "@/lib/service/HsService"
import { neededDocument, REFUND_PROBLEMS, refundTag } from "./refund-words"

const charge = (fields: Partial<ChargeDto>) => ({ kind: "booking", amountHt: 100, vat: 19, reversesKind: null, ...fields }) as ChargeDto
const fromReceipt = charge({ amountHt: -100, vat: -19, reversesKind: "ticket" })
const fromInvoice = charge({ amountHt: -50, vat: -9.5, reversesKind: "invoice" })

describe("refundTag", () => {
  it("says where a refund goes", () => {
    expect(refundTag(fromReceipt)).toBe("Refund, goes on a receipt")
    expect(refundTag(fromInvoice)).toBe("Refund, goes on a credit note")
  })

  it("leaves an ordinary line and a discount without one", () => {
    expect(refundTag(charge({}))).toBeNull()
    expect(refundTag(charge({ kind: "discount", amountHt: -10 }))).toBeNull()
  })
})

describe("neededDocument", () => {
  it("is a receipt as soon as a refund of a receipt is ticked, also when it comes to zero", () => {
    expect(neededDocument([fromReceipt])).toBe("ticket")
    expect(neededDocument([fromReceipt, charge({})])).toBe("ticket")
  })

  it("is an invoice for the refund of an invoice, and open for the rest", () => {
    expect(neededDocument([fromInvoice, charge({})])).toBe("invoice")
    expect(neededDocument([charge({})])).toBeNull()
    expect(neededDocument([])).toBeNull()
  })

  it("is neither for refunds of both kinds", () => {
    expect(neededDocument([fromReceipt, fromInvoice])).toBeNull()
  })
})

describe("the refusals for refunds on the wrong document", () => {
  it("names what to tick or untick, as the list marks it", () => {
    expect(REFUND_PROBLEMS).toEqual({
      refund_not_from_ticket:
        "A receipt only gives back what was paid on a receipt. Untick the refunds marked for a credit note and bill them on their own.",
      refund_document_mismatch:
        "The refunds ticked here cannot go on one document: some are marked for a receipt, some for a credit note. Tick only one kind. The list is up to date again.",
      refund_lines_incomplete:
        'What a cancelled booking gives back goes on one receipt. Tick every line of that booking marked "Refund, goes on a receipt". If one is missing from the list, it is on a draft invoice: discard that draft first.',
    })
  })
})
