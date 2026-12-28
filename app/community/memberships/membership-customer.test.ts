import { describe, expect, it } from "vitest"
import { membershipCustomer } from "./membership-customer"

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
