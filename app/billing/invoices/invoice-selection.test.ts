import type { ChargeDto } from "@/lib/service/HsService"
import { describe, expect, it } from "vitest"
import { invoiceTotals, selectionProblem, tickCharge, unfitDocuments } from "./invoice-selection"

describe("invoiceTotals", () => {
  it("adds VAT, and takes discounts off", () => {
    const totals = invoiceTotals([
      { amountHt: 100, vat: 19 },
      { amountHt: 0.1, vat: 0.019 },
      { amountHt: -10, vat: -1.9 },
    ], 0)
    expect(totals.total).toBe("107.219 TND")
    expect(totals.lines).toEqual([
      { label: "3 charges", amount: "90.1 TND" },
      { label: "VAT", amount: "17.119 TND" },
    ])
  })
  it("adds the timbre, as the invoice will", () => {
    const totals = invoiceTotals([{ amountHt: 1000, vat: 190 }], 1)
    expect(totals.total).toBe("1,191 TND")
    expect(totals.lines).toContainEqual({ label: "Timbre fiscal", amount: "1 TND" })
  })
  it("has no timbre line for a ticket, which passes 0", () => {
    const totals = invoiceTotals([{ amountHt: 100, vat: 19 }], 0)
    expect(totals.lines.map(({ label }) => label)).toEqual(["1 charge", "VAT"])
    expect(totals.total).toBe("119 TND")
  })

  it("leaves the timbre off when there is nothing to pay", () => {
    const totals = invoiceTotals([{ amountHt: 10, vat: 1.9 }, { amountHt: -10, vat: -1.9 }], 1)
    expect(totals.total).toBe("0 TND")
    expect(totals.lines).toHaveLength(2)
  })
  it("leaves the timbre off a credit note", () => {
    expect(invoiceTotals([{ amountHt: -10, vat: -1.9 }], 1).total).toBe("11.9 TND")
  })
  it("says that money goes back below zero, and how much", () => {
    expect(invoiceTotals([{ amountHt: -100, vat: -19 }], 0)).toMatchObject({ totalLabel: "To give back", total: "119 TND" })
    expect(invoiceTotals([{ amountHt: 100, vat: 19 }], 0).totalLabel).toBe("To pay")
  })
  it("is zero with nothing ticked", () => {
    expect(invoiceTotals([], 1).total).toBe("0 TND")
  })
})

const charge = (fields: Partial<ChargeDto>) => ({ kind: "booking", amountHt: 100, vat: 19, reversesKind: null, ...fields }) as ChargeDto
const ticketRefund = charge({ description: "Room, taken back", amountHt: -100, vat: -19, reversesKind: "ticket" })
const invoiceRefund = charge({ description: "Deposit, taken back", amountHt: -50, vat: -9.5, reversesKind: "invoice" })

describe("the document refunds need", () => {
  it("is free for ordinary lines", () => {
    expect(unfitDocuments([charge({})])).toEqual([])
    expect(selectionProblem([charge({})])).toBeNull()
  })
  it("is the kind of the sale, ordinary lines beside it or not", () => {
    expect(unfitDocuments([ticketRefund, charge({ amountHt: 20 })])).toEqual(["invoice"])
    expect(unfitDocuments([invoiceRefund, charge({})])).toEqual(["ticket"])
    expect(selectionProblem([ticketRefund])).toBeNull()
  })
  it("cannot be both", () => {
    expect(selectionProblem([ticketRefund, invoiceRefund])).toBe(
      "These refunds cannot go on one document. Untick “Deposit, taken back” and bill it on an invoice of its own.",
    )
  })
  it("cannot be a ticket over nothing", () => {
    expect(selectionProblem([ticketRefund, charge({ description: "Room" })])).toBe(
      "The refund of a receipt goes on a receipt, which cannot be zero. Untick “Room” and bill it on a document of its own.",
    )
    expect(selectionProblem([invoiceRefund, charge({ amountHt: 50, vat: 9.5 })])).toBeNull()
  })
})

describe("a refund that is not known to come from a ticket", () => {
  const unlinked = charge({ description: "Old room, taken back", amountHt: -50, vat: -9.5 })

  it("cannot go on a ticket, but on an invoice", () => {
    expect(unfitDocuments([unlinked])).toEqual(["ticket"])
    expect(selectionProblem([unlinked])).toBeNull()
  })
  it("can be on a ticket that takes money, or whose own refund is the reason it gives some back", () => {
    expect(unfitDocuments([unlinked, charge({})])).toEqual([])
    expect(unfitDocuments([unlinked, ticketRefund, charge({ amountHt: 60, vat: 11.4 })])).toEqual(["invoice"])
  })
  it("fits nowhere beside the refund of a ticket, and is named as the line to untick", () => {
    expect(unfitDocuments([ticketRefund, unlinked]).toSorted()).toEqual(["invoice", "ticket"])
    expect(selectionProblem([ticketRefund, unlinked])).toBe(
      "A receipt only gives back what was paid on a receipt. Untick “Old room, taken back” and bill it on an invoice of its own.",
    )
  })
  it("names each line once, also when several have to go", () => {
    const other = charge({ description: "Desk, taken back", amountHt: -10, vat: -1.9 })
    expect(selectionProblem([ticketRefund, unlinked, unlinked, other])).toBe(
      "A receipt only gives back what was paid on a receipt. Untick “Old room, taken back” and “Desk, taken back” and bill them on an invoice of their own.",
    )
  })
})

describe("what a booking gives back goes on one ticket", () => {
  const refund = { ...ticketRefund, bookingId: "b-1" }
  const discount = charge({ description: "Discount, taken back", kind: "discount", amountHt: 10, vat: 1.9, reversesKind: "ticket", bookingId: "b-1" })
  const waiting = [
    refund,
    discount,
    charge({ description: "Deposit, taken back", amountHt: -5, vat: -0.95, reversesKind: "invoice", bookingId: "b-1" }),
    charge({ description: "New price", bookingId: "b-1" }),
    { ...ticketRefund, description: "Another booking", bookingId: "b-2" },
    { ...ticketRefund, description: "No booking" },
  ]

  it("names the line that was unticked, whichever it is", () => {
    expect(selectionProblem([refund], { document: "ticket", waiting })).toBe(
      "What a booking gives back goes on one receipt. Tick “Discount, taken back” too.",
    )
    expect(selectionProblem([discount], { document: "ticket", waiting })).toContain("Tick “Room, taken back” too.")
  })
  it("asks for no credit note line, new sale or other booking", () => {
    expect(selectionProblem([refund, discount], { document: "ticket", waiting })).toBeNull()
  })
  it("asks for nothing beside an ordinary line of the booking", () => {
    expect(selectionProblem([charge({ bookingId: "b-1" })], { document: "ticket", waiting })).toBeNull()
  })
  it("asks for nothing on an invoice", () => {
    expect(selectionProblem([refund], { document: "invoice", waiting })).toBeNull()
  })
})

describe("tickCharge", () => {
  const list = [
    charge({ id: "sale", bookingId: "b-1" }),
    charge({ id: "refund", bookingId: "b-1", amountHt: -100, reversesKind: "ticket" }),
    charge({ id: "other", bookingId: "b-2" }),
    charge({ id: "deposit", kind: "deposit", amountHt: -30, reversesKind: "invoice" }),
    charge({ id: "plan", kind: "plan_fee" }),
  ]
  it("ticks the other lines of the booking with a refund line", () => {
    expect(tickCharge(list, ["other"], "refund", true).toSorted()).toEqual(["other", "refund", "sale"])
  })
  it("does so for a refund line that fits either document", () => {
    const free = list.map((line) => ({ ...line, reversesKind: null }))
    expect(tickCharge(free, [], "refund", true).toSorted()).toEqual(["refund", "sale"])
  })
  it("ticks an ordinary line alone, a discount included", () => {
    expect(tickCharge(list, [], "sale", true)).toEqual(["sale"])
    const discount = charge({ id: "cut", kind: "discount", bookingId: "b-1", amountHt: -10 })
    expect(tickCharge([...list, discount], [], "cut", true)).toEqual(["cut"])
  })
  it("adds nothing to a refund line of no booking", () => {
    expect(tickCharge(list, [], "deposit", true)).toEqual(["deposit"])
  })
  it("unticks one line only", () => {
    expect(tickCharge(list, ["sale", "refund"], "sale", false)).toEqual(["refund"])
  })
})
