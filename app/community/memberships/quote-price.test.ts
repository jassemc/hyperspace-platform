import { describe, expect, it } from "vitest"
import type { MembershipQuoteDto } from "@/lib/service/HsService"
import { formatSum, formatTtc } from "@/lib/format"
import { firstBill, quotePrice, saleTotals } from "./quote-price"

const line = (kind: "plan_fee" | "discount", amountHt: number, vat: number) => ({ kind, description: kind, amountHt, vatRate: 19, vat, discountCode: null })

const quote = (over: Partial<MembershipQuoteDto> = {}) =>
  ({
    planName: "Full time",
    discount: null,
    lines: [line("plan_fee", 160, 30.4), line("plan_fee", 30, 5.7)],
    cycleListHt: 190,
    cycleDiscountHt: 0,
    cycleNetHt: 190,
    depositHt: 0,
    setupFeeHt: 0,
    dueAtCreationHt: 190,
    cycleVat: 36.1,
    cycleTtc: 226.1,
    depositTtc: 0,
    setupFeeTtc: 0,
    dueAtCreationVat: 36.1,
    dueAtCreationTtc: 226.1,
    stampDuty: 1,
    ...over,
  }) as MembershipQuoteDto

describe("quotePrice", () => {
  it("names the plan and each extra, then the VAT, with the figures of the quote", () => {
    const price = quotePrice(quote(), ["Locker"])

    expect(price.lines).toEqual([
      { label: "Plan", amount: formatSum(160) },
      { label: "Locker", amount: formatSum(30) },
      { label: "VAT", amount: formatSum(36.1) },
    ])
    expect(price.total).toBe(formatSum(226.1))
    expect(price.once).toEqual([])
    expect([price.first, price.firstTotal]).toEqual([formatSum(226.1), 226.1])
  })

  it("shows the discount the quote took off, under its code", () => {
    const discounted = quote({
      discount: { code: "10LOYALTY" } as MembershipQuoteDto["discount"],
      lines: [line("plan_fee", 160, 30.4), line("discount", -16, -3.04)],
      cycleDiscountHt: -16,
      cycleVat: 27.36,
      cycleTtc: 171.36,
    })

    expect(quotePrice(discounted, []).lines).toEqual([
      { label: "Plan", amount: formatSum(160) },
      { label: "Discount 10LOYALTY", amount: formatSum(-16) },
      { label: "VAT", amount: formatSum(27.36) },
    ])
  })

  it("lists what is paid one time with VAT, and leaves out what is zero", () => {
    const price = quotePrice(quote({ depositHt: 50, depositTtc: 59.5, setupFeeHt: 0, setupFeeTtc: 0, dueAtCreationTtc: 285.6 }), ["Locker"])

    expect(price.once).toEqual([{ label: "Deposit", amount: formatTtc(59.5) }])
    expect(price.firstTotal).toBe(285.6)
  })

  it("calls an extra it has no name for an extra, and has no VAT line without VAT", () => {
    const price = quotePrice(quote({ cycleVat: 0, cycleTtc: 190 }), [])

    expect(price.lines).toEqual([
      { label: "Plan", amount: formatSum(160) },
      { label: "Extra", amount: formatSum(30) },
    ])
  })
})

describe("firstBill", () => {
  const price = quotePrice(quote(), ["Locker"])

  it("adds the timbre of the quote to an invoice", () => {
    expect(firstBill(price, { document: "invoice", paidBy: null })).toEqual({
      lines: [
        { label: "First time", amount: formatSum(226.1) },
        { label: "Timbre fiscal", amount: formatSum(1) },
      ],
      totalLabel: "To pay",
      total: formatSum(227.1),
    })
  })

  it("has no timbre on a ticket, and says when it is paid now", () => {
    expect(firstBill(price, { document: "ticket", paidBy: "cash" })).toEqual({
      lines: [{ label: "First time", amount: formatSum(226.1) }],
      totalLabel: "To pay now",
      total: formatSum(226.1),
    })
  })

  it("has no timbre when the quote has none, as when nothing is to pay", () => {
    const free = quotePrice(quote({ dueAtCreationTtc: 0, stampDuty: 0 }), [])

    expect(firstBill(free, { document: "invoice", paidBy: null }).total).toBe(formatSum(0))
  })
})

describe("saleTotals", () => {
  it("gives a sale's quote as a document's totals, with the timbre on an invoice only", () => {
    expect(saleTotals(quote(), "invoice")).toEqual({ lineCount: 2, totalHt: 190, totalVat: 36.1, stampDuty: 1, totalTtc: 227.1 })
    expect(saleTotals(quote(), "ticket")).toEqual({ lineCount: 2, totalHt: 190, totalVat: 36.1, stampDuty: 0, totalTtc: 226.1 })
  })
})
