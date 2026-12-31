import { describe, expect, it } from "vitest"
import { membershipCustomer, membershipPayer, payerInvoicesPath, payerOf } from "./membership-customer"

describe("membershipCustomer", () => {
  it("keeps the company of a company's own membership and makes up no member", () => {
    expect(membershipCustomer({ companyId: "c1" })).toEqual({ companyId: "c1", billTo: "company" })
  })
  it("cannot bill a company's own membership to a member", () => {
    expect(membershipCustomer({ companyId: "c1", billTo: "member" })?.billTo).toBe("company")
  })
  it("keeps both on an employee's seat, and who pays", () => {
    expect(membershipCustomer({ memberId: "m1", companyId: "c1" })).toEqual({ memberId: "m1", companyId: "c1", billTo: "company" })
    expect(membershipCustomer({ memberId: "m1", companyId: "c1", billTo: "member" })?.billTo).toBe("member")
  })
  it("bills a member's own membership to them", () => {
    expect(membershipCustomer({ memberId: "m1" })).toEqual({ memberId: "m1", billTo: "member" })
  })
  it("is nobody without either", () => {
    expect(membershipCustomer({})).toBeNull()
  })
})

describe("payerOf", () => {
  it.each([
    [{ memberId: "m" }, { memberId: "m" }],
    [{ companyId: "c" }, { companyId: "c" }],
    [{ memberId: "m", companyId: "c", billTo: "company" }, { companyId: "c" }],
    [{ memberId: "m", companyId: "c", billTo: "member" }, { memberId: "m" }],
  ])("of %o is %o, never both", (chosen, payer) => {
    expect(payerOf(membershipCustomer(chosen)!)).toEqual(payer)
  })
})

describe("membershipPayer", () => {
  const person = { id: "m1", kind: "member" } as const
  const company = { id: "c1", kind: "company" } as const

  it("is the person or the company that buys", () => {
    expect(membershipPayer({ customer: person, seatId: "", billTo: "company" })).toEqual(person)
    expect(membershipPayer({ customer: company, seatId: "", billTo: "company" })).toEqual(company)
  })
  it("is whoever “Who pays” names for a seat of a company", () => {
    expect(membershipPayer({ customer: company, seatId: "m2", billTo: "company" })).toEqual(company)
    expect(membershipPayer({ customer: company, seatId: "m2", billTo: "member" })).toEqual({ id: "m2", kind: "member" })
  })
  it("is the company when nobody has the seat, whatever was answered before", () => {
    expect(membershipPayer({ customer: company, seatId: "", billTo: "member" })).toEqual(company)
  })
  it("is nobody before a customer is chosen", () => {
    expect(membershipPayer({ customer: null, seatId: "", billTo: "company" })).toBeNull()
  })
})

describe("payerInvoicesPath", () => {
  it("opens the invoices of who pays", () => {
    expect(payerInvoicesPath({ memberId: "m-1" })).toBe("/community/members/m-1?tab=invoices")
    expect(payerInvoicesPath({ companyId: "co-1" })).toBe("/community/companies/co-1?tab=invoices")
  })
})
