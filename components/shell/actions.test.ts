import { expect, it, vi } from "vitest"
import { getListInvoices, getListMemberships, getListOpportunities, getListPlans } from "@/lib/service"
import { searchAction } from "./actions"

const { empty } = vi.hoisted(() => ({ empty: async () => ({ results: [], meta: { totalItems: 0 } }) }))
vi.mock("@/lib/service", () => ({
  getBooking: vi.fn(), getListBookings: empty, getListCompanies: empty, getListMembers: empty, getListInvoices: vi.fn(empty),
  getListMemberships: vi.fn(empty), getListOpportunities: vi.fn(empty), getListPlans: vi.fn(empty),
}))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))
vi.mock("@/app/booking/bookings/lookups", () => ({ bookingLookups: vi.fn() }))

it("finds invoices and tickets in one group that names both", async () => {
  vi.mocked(getListInvoices).mockResolvedValue({
    results: [{ id: "t-1", kind: "ticket", number: "T-2027-0001", memberName: "Person One", totalTtc: 119, status: "paid", replacedBy: null, takenBack: { total: 0, waiting: 0 } }],
  } as never)
  const groups = await searchAction("T-2027")
  expect(vi.mocked(getListInvoices).mock.calls[0][0]).not.toHaveProperty("kind")
  expect(groups.find(({ label }) => label === "Invoices and receipts")).toEqual({
    label: "Invoices and receipts",
    hits: [{ id: "t-1", title: "T-2027-0001", detail: "Person One, 119 TND, Paid", href: "/billing/invoices/t-1" }],
  })
})

const found = (results: object[]) => ({ results, meta: { totalItems: results.length } }) as never

it("finds memberships, day passes, opportunities and plans, each opening its own page", async () => {
  vi.mocked(getListMemberships).mockImplementation(async ({ dayPass }) =>
    found([
      dayPass
        ? { id: "d-1", name: "Shuttle", member: { fullName: "Person One" }, startsAt: "2027-01-04", status: "active" }
        : { id: "m-1", name: "Orbit", company: { name: "Acme" }, member: { fullName: "Person One" }, startsAt: "2027-01-01", status: "active" },
    ]),
  )
  vi.mocked(getListOpportunities).mockResolvedValue(
    found([{ id: "o-1", member: { fullName: "Person Two", phone: "22 123 456" }, contactName: "Typed Name", contactPhone: "55 000 111", contactCompany: "Typed SARL", requestedPlan: { name: "Orbit" }, interest: "coworking", stage: "new" }]),
  )
  vi.mocked(getListPlans).mockResolvedValue(found([{ id: "p-1", name: "Orbit", priceHt: 160, vatRate: 19, status: "archived" }]))

  const groups = await searchAction("orbit")

  expect(vi.mocked(getListOpportunities).mock.calls[0][0]).not.toHaveProperty("awaitingBooking")
  expect(groups.slice(-4)).toEqual([
    { label: "Memberships", hits: [{ id: "m-1", title: "Acme", detail: "Orbit, Active", href: "/community/memberships/m-1" }] },
    { label: "Day passes", hits: [{ id: "d-1", title: "Person One", detail: "Shuttle, 4 Jan 2027", href: "/community/memberships/d-1" }] },
    { label: "Opportunities", hits: [{ id: "o-1", title: "Person Two", detail: "Typed Name, 55 000 111, Typed SARL, Orbit, New", href: "/community/opportunities?opportunity=o-1" }] },
    { label: "Plans", hits: [{ id: "p-1", title: "Orbit", detail: "190.4 TND TTC, No longer sold", href: "/space/plan?plan=p-1" }] },
  ])
})
