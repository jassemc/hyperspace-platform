import type { ChargeDto } from "@/lib/service/HsService"
import { describe, expect, it } from "vitest"
import { documentTotals, selectionProblem, tickCharge, totalToPay, unfitDocuments } from "./invoice-selection"

const quoted = (totalHt: number, totalVat: number, stampDuty = 0, lineCount = 1) => ({
  lineCount,
  totalHt,
  totalVat,
  stampDuty,
  totalTtc: Math.round((totalHt + totalVat + stampDuty) * 1000) / 1000,
})

describe("documentTotals", () => {
  it("shows the sums of the quote, and counts its charges", () => {
    const totals = documentTotals(quoted(90.1, 17.119, 0, 3))
    expect(totals.total).toBe("107.219 TND")
    expect(totals.lines).toEqual([
      { label: "3 charges", amount: "90.1 TND" },
      { label: "VAT", amount: "17.119 TND" },
    ])
  })
  it("shows the timbre the quote has, and none when it has none", () => {
    const totals = documentTotals(quoted(1000, 190, 1))
    expect(totals.total).toBe("1,191 TND")
    expect(totals.lines).toContainEqual({ label: "Timbre fiscal", amount: "1 TND" })
    expect(documentTotals(quoted(100, 19)).lines.map(({ label }) => label)).toEqual(["1 charge", "VAT"])
  })
  it("says that money goes back below zero, and how much", () => {
    expect(documentTotals(quoted(-100, -19))).toMatchObject({ totalLabel: "To give back", total: "119 TND" })
    expect(documentTotals(quoted(100, 19)).totalLabel).toBe("To pay")
  })
})

describe("totalToPay", () => {
  it("is zero for lines that add up to nothing before VAT, when only rounding is left of the VAT", () => {
    const lines = [
      { amountHt: 8.403, vat: 1.597 },
      { amountHt: -1.681, vat: -0.319 },
      { amountHt: -6.722, vat: -1.277 },
    ]
    expect(totalToPay(lines.map(charge))).toBe(0)
    expect(totalToPay([charge({}), charge({ amountHt: -40, vat: -7.6 })])).toBe(71.4)
  })
  it("is what the VAT leaves when the lines have different rates", () => {
    expect(totalToPay([charge({ amountHt: 100, vat: 7 }), charge({ amountHt: -100, vat: -19 })])).toBe(-12)
  })
  it("is exact for the refund of a receipt, as the API takes any total but zero", () => {
    const refund = charge({ amountHt: -8.403, vat: -1.597, reversesKind: "ticket" })
    expect(totalToPay([refund, charge({ amountHt: 8.403, vat: 1.596 })])).toBe(-0.001)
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
  it("can be a ticket over nothing before VAT, when the VAT leaves something", () => {
    expect(selectionProblem([ticketRefund, charge({ amountHt: 100, vat: 7 })])).toBeNull()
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
