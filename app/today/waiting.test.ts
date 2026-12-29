import { describe, expect, it } from "vitest"
import type { ChargeDto, MembershipDto } from "@/lib/service/HsService"
import { chargesByCustomer, dayMonth, daysLate, endingSoon, expiringBefore, toRenew } from "./waiting"

const charge = (over: Partial<ChargeDto>) =>
  ({
    kind: "booking",
    amountHt: 100,
    createdAt: "2026-12-10T09:00:00Z",
    ...over,
  }) as ChargeDto

const atlas = { companyId: "c1", company: { id: "c1", name: "Atlas Studio" } }
const sami = { memberId: "m1", member: { id: "m1", fullName: "Sami Gharbi" } }

describe("chargesByCustomer", () => {
  it("adds up each customer's charges, the longest waiting first", () => {
    const groups = chargesByCustomer([
      charge({ ...sami, amountHt: 120, createdAt: "2026-12-05T09:00:00Z" }),
      charge({ ...atlas, amountHt: 0.1 }),
      charge({ ...atlas, amountHt: 0.2, createdAt: "2026-12-01T09:00:00Z" }),
    ])

    expect(groups).toEqual([
      { kind: "company", id: "c1", name: "Atlas Studio", count: 2, totalHt: 0.3, since: "2026-12-01T09:00:00Z" },
      { kind: "member", id: "m1", name: "Sami Gharbi", count: 1, totalHt: 120, since: "2026-12-05T09:00:00Z" },
    ])
  })

  it("takes a discount line off the total without counting it as a charge", () => {
    const [group] = chargesByCustomer([
      charge({ ...sami, amountHt: 100 }),
      charge({ ...sami, amountHt: -10, kind: "discount" }),
    ])

    expect([group.count, group.totalHt]).toEqual([1, 90])
  })
})

describe("endingSoon", () => {
  const membership = (id: string, endsAt: string, cancelledAt: string | null = null) =>
    ({ id, endsAt, cancelledAt }) as MembershipDto

  it("sorts by end date and marks the ones that are leaving", () => {
    const rows = endingSoon([
      membership("late", "2027-01-20"),
      membership("soon", "2027-01-02", "2026-12-01T00:00:00Z"),
    ])

    expect(rows.map((row) => [row.membership.id, row.leaving])).toEqual([
      ["soon", true],
      ["late", false],
    ])
  })
})

describe("toRenew", () => {
  it("puts the one waiting longest first", () => {
    const membership = (id: string, nextRenewalAt: string) => ({ id, nextRenewalAt }) as MembershipDto
    expect(toRenew([membership("b", "2026-12-20"), membership("a", "2026-10-01")]).map(({ id }) => id)).toEqual(["a", "b"])
  })
})

describe("dayMonth", () => {
  it("reads a calendar date without shifting it", () => {
    expect(dayMonth("2027-01-10")).toBe("10 January")
  })
})

describe("expiringBefore", () => {
  it("adds 30 days to the location's own date", () => {
    // 23:30 UTC on the 25th is already the 26th in Tunis (UTC+1).
    const now = new Date("2026-12-25T23:30:00Z")
    expect(expiringBefore("Africa/Tunis", now)).toBe("2027-01-25")
    expect(expiringBefore("UTC", now)).toBe("2027-01-24")
  })
})

describe("daysLate", () => {
  it("counts calendar days since the due date", () => {
    expect(daysLate("2026-12-14", "2026-12-26")).toBe("12 days late")
    expect(daysLate("2026-12-25", "2026-12-26")).toBe("1 day late")
  })

  it("reads a due date sent with a time as its date", () => {
    expect(daysLate("2026-12-24T00:00:00.000Z", "2026-12-26")).toBe("2 days late")
  })
})
