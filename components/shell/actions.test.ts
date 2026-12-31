import { expect, it, vi } from "vitest"
import { getListInvoices } from "@/lib/service"
import { searchAction } from "./actions"

const { empty } = vi.hoisted(() => ({ empty: async () => ({ results: [], meta: { totalItems: 0 } }) }))
vi.mock("@/lib/service", () => ({
  getBooking: vi.fn(), getListBookings: empty, getListCompanies: empty, getListMembers: empty, getListInvoices: vi.fn(),
}))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))
vi.mock("@/app/booking/bookings/lookups", () => ({ bookingLookups: vi.fn() }))

it("finds invoices and tickets in one group that names both", async () => {
  vi.mocked(getListInvoices).mockResolvedValue({
    results: [{ id: "t-1", kind: "ticket", number: "T-2027-0001", memberName: "Person One", totalTtc: 119, status: "paid", replacedBy: null, takenBack: { total: 0, waiting: 0 } }],
  } as never)
  const groups = await searchAction("T-2027")
  expect(vi.mocked(getListInvoices).mock.calls[0][0]).not.toHaveProperty("kind")
  expect(groups.at(-1)).toEqual({
    label: "Invoices and receipts",
    hits: [{ id: "t-1", title: "T-2027-0001", detail: "Person One, 119 TND, Paid", href: "/billing/invoices/t-1" }],
  })
})
