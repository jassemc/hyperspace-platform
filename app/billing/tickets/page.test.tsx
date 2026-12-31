import { beforeEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { currentRole } from "@/lib/auth/role"
import { getListInvoices, getTicketReport } from "@/lib/service"
import TicketsPage from "./page"

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/billing/tickets",
  redirect: vi.fn(),
  notFound: vi.fn(),
}))
vi.mock("@/lib/service", () => ({ getListInvoices: vi.fn(), getTicketReport: vi.fn() }))
vi.mock("@/lib/auth/role", () => ({ currentRole: vi.fn() }))
vi.mock("@/app/billing/invoices/add-invoice-form", () => ({ AddInvoiceForm: () => null }))
vi.mock("@/app/billing/invoices/invoice-row-menu", () => ({ InvoiceRowMenu: () => null }))

const ticket = {
  id: "t-1", kind: "ticket", number: "T-2027-0001", memberId: "m-1", memberName: "Person One", status: "paid",
  totalTtc: 119, paid: 119, refunded: 0, issuedAt: "2027-01-05", dueAt: "2027-01-05", autoRenewal: false, replacedBy: null, takenBack: { total: 0, waiting: 0 },
}
const none = { count: 0, ht: 0, vat: 0, ttc: 0 }
const sale = { count: 1, ht: 100, vat: 19, ttc: 119 }
const report = { rows: [], sales: sale, deposits: none, replacedByInvoice: none, replacedEarlierInvoice: none }

const tickets = (...results: unknown[]) =>
  vi.mocked(getListInvoices).mockResolvedValue({ results, meta: { totalItems: results.length } } as never)
const page = async (params: Record<string, string> = {}) =>
  renderToStaticMarkup(await TicketsPage({ searchParams: Promise.resolve(params) }))

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ now: new Date("2027-01-15T10:00:00Z"), toFake: ["Date"] })
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.mocked(currentRole).mockResolvedValue("admin")
  vi.mocked(getTicketReport).mockResolvedValue(report as never)
  tickets(ticket)
  return () => void vi.useRealTimers()
})

describe("the tickets page", () => {
  it("lists the tickets of this month, with their sums and the file for an admin", async () => {
    const html = await page()
    expect(getListInvoices).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ kind: "ticket", issuedFrom: "2027-01-01", issuedTo: "2027-01-15" }),
    )
    expect(getTicketReport).toHaveBeenCalledExactlyOnceWith({ from: "2027-01-01", to: "2027-01-15" })
    expect(html).toContain("T-2027-0001")
    expect(html).toContain("All receipts, January 2027")
    expect(html).toContain('href="/api/tickets/download?from=2027-01-01&amp;to=2027-01-15"')
    expect(html).not.toContain("Deposits")
    expect(html).not.toContain("on an invoice")
  })

  it("takes the days and the search in the address; the sums stay those of all tickets", async () => {
    await page({ from: "2026-11-01", to: "2026-12-31", name: "one", page: "2" })
    expect(getListInvoices).toHaveBeenCalledWith(
      expect.objectContaining({ issuedFrom: "2026-11-01", issuedTo: "2026-12-31", q: "one", offset: 10 }),
    )
    expect(getTicketReport).toHaveBeenCalledWith({ from: "2026-11-01", to: "2026-12-31" })
  })

  it.each(["staff", null] as const)("asks for no report for the role %s, and offers no file", async (role) => {
    vi.mocked(currentRole).mockResolvedValue(role)
    const html = await page()
    expect(getTicketReport).not.toHaveBeenCalled()
    expect(html).toContain("T-2027-0001")
    expect(html).not.toContain("All receipts")
    expect(html).not.toContain("/api/tickets/download")
    expect(html).toContain("New receipt")
    expect(html).not.toContain("could not be loaded")
  })

  it("says that there are none, without sums or a file", async () => {
    tickets()
    vi.mocked(getTicketReport).mockResolvedValue({ ...report, sales: none } as never)
    const html = await page()
    expect(html).toContain("No receipts for January 2027.")
    expect(html).not.toContain("All receipts")
    expect(html).not.toContain("/api/tickets/download")
  })

  it("speaks of one day as of a month", async () => {
    tickets()
    vi.mocked(getTicketReport).mockResolvedValue({ ...report, sales: none } as never)
    expect(await page({ from: "2027-01-05", to: "2027-01-05" })).toContain("No receipts for 5 Jan 2027.")
    expect(await page({ from: "2027-01-05", to: "2027-01-07" })).toContain("No receipts for 5 Jan to 7 Jan 2027.")
  })

  it("counts the month in Tunis, where the last hour of January in UTC is February", async () => {
    vi.setSystemTime(new Date("2027-01-31T23:30:00Z"))
    const html = await page()
    expect(getTicketReport).toHaveBeenCalledExactlyOnceWith({ from: "2027-02-01", to: "2027-02-01" })
    expect(html).toContain("All receipts, February 2027")
  })

  it("shows the sums when the list could not be loaded, and does not say that there are none", async () => {
    vi.mocked(getListInvoices).mockRejectedValue(new Error("down"))
    const html = await page()
    expect(html).toContain("All receipts, January 2027")
    expect(html).not.toContain("No receipts")
  })

  it("keeps the list when the sums could not be loaded, and says so", async () => {
    vi.mocked(getTicketReport).mockRejectedValue(new Error("down"))
    const html = await page()
    expect(html).toContain("T-2027-0001")
    expect(html).toContain("The totals could not be loaded.")
    expect(html).not.toContain("/api/tickets/download")
  })

  it("does not speak of both sums when there is one", async () => {
    vi.mocked(getTicketReport).mockResolvedValue({ ...report, replacedByInvoice: sale } as never)
    const html = await page()
    expect(html).toContain("These are also on an invoice")
    expect(html).not.toContain("in both")
  })

  it("shows deposits apart, and what an invoice counts too as it is, never taken off", async () => {
    vi.mocked(getTicketReport).mockResolvedValue({
      ...report,
      sales: { count: 3, ht: 300, vat: 57, ttc: 357 },
      deposits: { count: 1, ht: 50, vat: 0, ttc: 50 },
      replacedByInvoice: sale,
      replacedEarlierInvoice: sale,
    } as never)
    const html = await page()
    for (const text of ["357 TND", "300 TND", "57 TND", "Deposits", "50 TND", "Replaced by an invoice", "Replaced an invoice of an earlier month"]) {
      expect(html).toContain(text)
    }
    expect(html).toContain("These are also on an invoice")
    expect(html).toContain("A receipt can be in both.")
    expect(html).not.toContain("238 TND")
  })
})
