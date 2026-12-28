import { describe, expect, it } from "vitest"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import { invoiceCounts, memberTabCounts } from "./member-tab-counts"

const member = {
  memberships: { total: 2, active: 1 },
  bookings: { total: 5, upcoming: 0 },
  checkins: { total: 40 },
  credits: { total: 21, recent: [{}, {}, {}, {}, {}] },
  charges: { total: 7, uninvoiced: 1 },
  invoices: { total: 3, open: 1, overdue: 1, byStatus: [{ status: "sent", count: 1 }, { status: "paid", count: 2 }] },
} as unknown as MemberDetailsDto

describe("memberTabCounts", () => {
  it("counts every row a tab lists, not only the ones that need work", () => {
    expect(memberTabCounts(member)).toEqual({
      memberships: 2,
      bookings: 5,
      checkins: 40,
      credits: 21,
      charges: 7,
      invoices: 3,
    })
  })
})

describe("invoiceCounts", () => {
  it("has every status, zero where there is none, and the overdue ones apart", () => {
    expect(invoiceCounts(member.invoices)).toEqual({ draft: 0, sent: 1, overdue: 1, paid: 2, void: 0 })
  })

  it("claims nothing when the API does not say", () => {
    expect(invoiceCounts({ total: 1, open: 0 } as MemberDetailsDto["invoices"])).toEqual({})
  })
})
