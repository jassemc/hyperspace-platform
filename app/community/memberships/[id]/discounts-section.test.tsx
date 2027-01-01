import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import type { MembershipDto } from "@/lib/service/HsService"
import { DiscountsSection } from "./discounts-section"

// Closed here, and what they reach runs on the server.
vi.mock("../add-discount-dialog", () => ({ AddDiscountDialog: () => null }))
vi.mock("../use-membership-mutations", () => ({ useMembershipMutations: () => ({ pending: null, removeDiscount: vi.fn() }) }))

const student = { id: "row-1", code: "STUDENT", kind: "plan", percentOff: 20, planFeeOnly: true, note: "Card seen" }
const html = (over: object = {}, kind = "recurring") =>
  renderToStaticMarkup(
    <DiscountsSection
      today="2027-01-10"
      membership={
        {
          status: "active",
          planSnapshot: { plan: { kind, cycleMonths: 1 }, extras: [] },
          discounts: [student],
          cycle: { totalHt: 370 },
          nextBill: { startsAt: "2027-02-01", totalHt: 295.333, lines: [{ kind: "discount", discountCode: "STUDENT", amountHt: -80 }] },
          ...over,
        } as unknown as MembershipDto
      }
    />
  )

it("shows each discount, the next bill and the usual price", () => {
  for (const words of ["STUDENT", "20% off the plan", "always", "Card seen", "Next bill, 1 Feb", "295.333 TND HT", "Usual price", "370 TND HT"]) {
    expect(html()).toContain(words)
  }
  expect(html()).toContain("Add discount")
  expect(html()).toContain('aria-label="Remove STUDENT"')
})

it("names the voucher a discount came from", () => {
  expect(html({ discounts: [{ ...student, voucherCode: "K7PM-4XQ2" }] })).toContain("from voucher K7PM-4XQ2")
  expect(html()).not.toContain("voucher")
})

it("shows the usual price of the plan or price that comes, not the one of today, beside its next bill", () => {
  const planned = { planName: "Full Time", cycleNetHt: 138, priceOnly: false }
  expect(html({ plannedChange: planned })).toContain("Usual price with Full Time")
  expect(html({ plannedChange: planned })).toContain("138 TND HT")
  expect(html({ plannedChange: planned })).not.toContain("370 TND HT")
  expect(html({ plannedChange: { ...planned, priceOnly: true } })).toContain("Usual price from then")
})

it("says that no bill will come", () => {
  expect(html({ nextBill: null })).toContain("None will come")
  expect(html({ discounts: [] })).toContain("No discounts.")
})

it("has no buttons once the membership is cancelled or has ended", () => {
  expect(html({ cancelledAt: "2027-01-05" })).not.toContain("<button")
  expect(html({ status: "ended", nextBill: null })).not.toContain("<button")
})

it("keeps the discount on the bill of a plan sold once, where one for rooms can still be added", () => {
  const once = html({ nextBill: null }, "one_off")
  expect(once).toContain("Add discount")
  expect(once).not.toContain("Remove STUDENT")
  expect(once).not.toContain("Next bill")
})
