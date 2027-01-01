import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import type { VoucherDto } from "@/lib/service/HsService"
import { VouchersSection } from "./vouchers-section"

const voucher = { id: "v-1", code: "K7PM-4XQ2", state: "open", discountCode: "FREEWEEK", kind: "plan", freeCount: 1, freeUnit: "week", validUntil: "2027-03-31" } as VoucherDto
const html = (vouchers: { results: VoucherDto[] | null; total: number }) => renderToStaticMarkup(<VouchersSection vouchers={vouchers} name="Sara Ali" />)

it("lists the vouchers given to this person", () => {
  const page = html({ results: [voucher, { ...voucher, id: "v-2", state: "used", usedAt: "2027-01-03T10:00:00Z", membershipId: "ms-1" }], total: 2 })
  for (const words of ["Vouchers", "K7PM-4XQ2", "FREEWEEK, 1 free week", "until 31 Mar 2027", "Open", "Used on 3 Jan 2027", "/community/memberships/ms-1"]) {
    expect(page).toContain(words)
  }
  expect(page).not.toContain("See all")
})

it("leads to the rest in the list of vouchers", () => {
  expect(html({ results: [voucher], total: 8 })).toContain('href="/billing/discounts?tab=vouchers&amp;name=Sara+Ali"')
})

it("is hidden when there are none, and says when they could not be loaded", () => {
  expect(html({ results: [], total: 0 })).toBe("")
  expect(html({ results: null, total: 0 })).toContain("could not be loaded")
})
