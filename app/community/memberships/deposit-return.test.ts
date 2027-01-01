import { describe, expect, it } from "vitest"
import { BILL_WHAT_GOES_BACK, DEPOSIT_PROBLEMS, depositAmount, depositAmountProblem, depositHeld, depositVatRate, uninvoicedChargesHref } from "./deposit-return"

describe("depositHeld", () => {
  it("is what the API says is held, and nothing when it says nothing", () => {
    expect(depositHeld({ depositHeldHt: 1200 })).toBe(1200)
    expect(depositHeld({ depositHeldHt: 0 })).toBe(0)
    expect(depositHeld({})).toBe(0)
  })
})

describe("depositAmountProblem", () => {
  it("wants an amount above zero", () => {
    expect(depositAmountProblem("", 1200)).toBe("Type an amount above 0.")
    expect(depositAmountProblem("0", 1200)).toBe("Type an amount above 0.")
    expect(depositAmountProblem("-1", 1200)).toBe("Type an amount above 0.")
  })

  it("takes a part or all of what is held, and nothing above it", () => {
    expect(depositAmountProblem("300", 1200)).toBeNull()
    expect(depositAmountProblem("1200", 1200)).toBeNull()
    expect(depositAmountProblem("1200.5", 1200)).toBe("Only 1,200 TND HT is held.")
  })
})

describe("depositVatRate", () => {
  const held = (planRate: number | null, ...extras: [deposit: number, vatRate: number][]) =>
    depositVatRate({ plan: { deposit: 100, vatRate: planRate }, extras: extras.map(([deposit, vatRate]) => ({ deposit, vatRate })) } as never)

  it("is the rate all of them share, and ignores extras without a deposit", () => {
    expect(held(19)).toBe(19)
    expect(held(19, [20, 19], [0, 7])).toBe(19)
  })

  it("is unknown with more than one rate, or none on record", () => {
    expect(held(19, [20, 7])).toBeNull()
    expect(held(null)).toBeNull()
  })
})

describe("depositAmount", () => {
  it("asks the API for everything by sending no amount, so a deposit is never left a millime short", () => {
    expect(depositAmount(1200, 1200)).toBeUndefined()
    expect(depositAmount(300, 1200)).toBe(300)
  })
})

describe("uninvoicedChargesHref", () => {
  it("opens the charges to invoice of the customer the lines went to", () => {
    expect(uninvoicedChargesHref([{ companyId: "c1", memberId: null }])).toBe("/community/companies/c1?tab=charges&status=uninvoiced")
    expect(uninvoicedChargesHref([{ companyId: null, memberId: "m1" }])).toBe("/community/members/m1?tab=charges&status=uninvoiced")
  })

  it("opens all charges to invoice when the customer is not known", () => {
    expect(uninvoicedChargesHref([])).toBe("/billing/charges?status=uninvoiced")
  })
})

describe("the API's refusals", () => {
  it.each(["no_deposit_held", "deposit_return_exceeds_held"])("has plain words for %s", (code) =>
    expect(DEPOSIT_PROBLEMS[code]).toMatch(/^[A-Z].*\.$/),
  )
})

it("says for both documents how the money going back is recorded", () => {
  expect(BILL_WHAT_GOES_BACK).toMatch(/receipt.*at once.*credit note.*record the refund/)
})
