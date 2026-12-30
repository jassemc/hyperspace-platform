import { describe, expect, it } from "vitest"
import type { CompanyDetailsDto, MemberDetailsDto } from "@/lib/service/HsService"
import { invoiceCounts, tabCounts } from "./tab-counts"

const member = {
  memberships: { total: 2, active: 1 },
  dayPasses: { total: 6 },
  bookings: { total: 5, upcoming: 0 },
  checkins: { total: 40 },
  credits: { total: 21, recent: [{}, {}, {}, {}, {}] },
  charges: { total: 7, uninvoiced: 1 },
  invoices: { total: 3, open: 1, overdue: 1, byStatus: [{ status: "sent", count: 1 }, { status: "paid", count: 2 }] },
} as unknown as MemberDetailsDto

describe("tabCounts", () => {
  it("counts every row a tab lists, not only the ones that need work", () => {
    expect(tabCounts(member)).toEqual({
      memberships: 2,
      passes: 6,
      bookings: 5,
      checkins: 40,
      credits: 21,
      charges: 7,
      invoices: 3,
    })
  })

  it("counts the people of a company, who have no visits of their own there", () => {
    const { checkins, dayPasses, ...shared } = member
    const company = { ...shared, members: { total: 12, active: 3 } } as unknown as CompanyDetailsDto
    expect(checkins.total).toBe(40)
    expect(dayPasses.total).toBe(6)
    expect(tabCounts(company)).toMatchObject({ members: 12, memberships: 2, passes: undefined, checkins: undefined })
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
