import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { currentRole } from "@/lib/auth/role"
import { getInvoice, getMember } from "@/lib/service"
import type { InvoiceDto } from "@/lib/service/HsService"
import InvoicePage from "./page"

vi.mock("next/navigation", () => ({ useRouter: () => ({}), notFound: vi.fn() }))
vi.mock("@/lib/auth/role", () => ({ currentRole: vi.fn() }))
vi.mock("@/lib/service", () => ({ getInvoice: vi.fn(), getCompany: vi.fn(), getMember: vi.fn(async () => ({ fullName: "Test Person" })) }))
vi.mock("../actions", () => ({}))
// A closed menu draws none of its items, so these draw them in place.
vi.mock("@/components/record/record-menu", () => ({
  RecordMenu: ({ label, children }: { label: string; children: ReactNode }) => <div aria-label={`Open actions for ${label}`}>{children}</div>,
}))
vi.mock("@/components/ui/dropdown-menu", () => ({ DropdownMenuItem: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock("@/app/billing/tickets/actions", () => ({}))
vi.mock("@/components/form/customer-search", () => ({}))

const line = { id: "c-1", kind: "plan_fee", description: "Day pass", amountHt: 100, vatRate: 19, vat: 19 }
const invoice = {
  id: "i-1", kind: "invoice", number: "HS-2027-0042", memberId: "m-1", companyId: null, status: "sent",
  issuedAt: "2027-01-05", dueAt: "2027-02-04", createdAt: "2027-01-05T09:00:00Z",
  totalHt: 100, totalVat: 19, stampDuty: 1, totalTtc: 120, paid: 0, refunded: 0,
  autoRenewal: false, takenBack: { total: 0, waiting: 0 }, replacedBy: null, replaces: null, charges: [line],
} as unknown as InvoiceDto
const ticket = { ...invoice, id: "t-1", kind: "ticket", number: "T-2027-0001", status: "paid", stampDuty: 0, totalTtc: 119, paid: 119 } as InvoiceDto

const page = async (document: InvoiceDto) => {
  vi.mocked(getInvoice).mockResolvedValue(document as never)
  return renderToStaticMarkup(await InvoicePage({ params: Promise.resolve({ id: document.id }) }))
}

beforeEach(() => vi.mocked(currentRole).mockResolvedValue("staff"))

describe("the page of a ticket", () => {
  it("has no due date and nothing outstanding, and goes back to the tickets", async () => {
    const html = await page(ticket)
    expect(html).toContain("Receipt for Test Person")
    expect(html).toContain('href="/billing/tickets"')
    expect(html).toContain("Back to receipts")
    expect(html).not.toContain(">Due<")
    expect(html).not.toContain("Outstanding")
    for (const words of ["Refund this receipt", "Switch to invoice", "Download PDF"]) expect(html).toContain(words)
  })

  it("names the person, not who their invoices are made out to", async () => {
    vi.mocked(getMember).mockResolvedValue({ fullName: "Test Person", billingName: "Person Consulting" } as never)
    expect(await page(ticket)).toContain("Receipt for Test Person")
    expect(await page(invoice)).toContain("Billed to Person Consulting")
    vi.mocked(getMember).mockResolvedValue({ fullName: "Test Person" } as never)
  })

  it("offers only the PDF on a refund ticket", async () => {
    const html = await page({ ...ticket, totalTtc: -119, paid: 0, refunded: 119 })
    expect(html).toContain("Refund receipt for Test Person")
    expect(html).toContain("Refunded")
    expect(html).not.toContain("Still to give back")
    expect(html).not.toContain("Refund this receipt")
    expect(html).not.toContain("Switch to invoice")
  })
})

describe("a ticket of which something was taken back", () => {
  it("says that the refund goes on a receipt, and offers to make it", async () => {
    const html = await page({ ...ticket, takenBack: { total: 119, waiting: 119 } })
    expect(html).toContain("Refund waiting")
    expect(html).toContain("The refund still has to be given back on a receipt.")
    expect(html).toMatch(/<button[^>]*>.*New receipt<\/button>/)
    expect(html).not.toContain("Refund this receipt")
    expect(html).not.toContain("Switch to invoice")
  })

  it("asks for nothing more once it is billed", async () => {
    const html = await page({ ...ticket, takenBack: { total: 20, waiting: 0 } })
    expect(html).toContain("Partly refunded")
    expect(html).not.toContain("still has to be given back")
    expect(html).not.toContain("New receipt")
  })
})

describe("a replaced document", () => {
  it("links to the new one, where its lines are, and shows nothing as unpaid", async () => {
    const html = await page({ ...ticket, status: "void", paid: 0, charges: [], replacedBy: { id: "i-1", number: "HS-2027-0042", issuedAt: "2027-01-06" } })
    expect(html).toMatch(/Replaced by <a[^>]*href="\/billing\/invoices\/i-1"[^>]*>HS-2027-0042<\/a>/)
    expect(html).toContain("Its lines are on HS-2027-0042 now.")
    expect(html).not.toContain("has no lines")
    expect(html).not.toContain("Paid")
    expect(html).not.toContain("Void")
  })

  it("shows no amount to pay on an invoice a ticket took over", async () => {
    const html = await page({ ...invoice, status: "void", charges: [], replacedBy: { id: "t-1", number: "T-2027-0001", issuedAt: "2027-01-05" } })
    expect(html).toContain("Back to invoices")
    expect(html).not.toContain("Outstanding")
    expect(html).not.toContain(">Due<")
  })

  it("is named on the document that took over", async () => {
    const html = await page({ ...invoice, status: "paid", paid: 120, replaces: { id: "t-1", number: "T-2027-0001", issuedAt: "2027-01-05" } })
    expect(html).toMatch(/Replaces <a[^>]*href="\/billing\/invoices\/t-1"[^>]*>T-2027-0001<\/a>/)
  })
})

describe("the page of an invoice", () => {
  it("still says when it is due and what is outstanding", async () => {
    const html = await page(invoice)
    expect(html).toContain("Billed to Test Person")
    expect(html).toContain(">Due<")
    expect(html).toContain("Outstanding")
    expect(html).not.toContain("Switch to receipt")
  })

  it("says Overdue once the day to pay has passed, as the list does", async () => {
    const html = await page({ ...invoice, dueAt: "2020-01-01" })
    expect(html).toContain(">Overdue<")
    expect(html).not.toContain(">Sent<")
  })

  it("has the menu of the list, with the payment for staff and the void for an administrator", async () => {
    const html = await page(invoice)
    for (const words of ["Open actions for HS-2027-0042", "Record a payment", "Download PDF"]) expect(html).toContain(words)
    expect(html).not.toContain("Void")
    vi.mocked(currentRole).mockResolvedValue("admin")
    expect(await page(invoice)).toContain("Void")
  })

  it("offers to issue or discard a draft, and nothing that needs a number", async () => {
    const html = await page({ ...invoice, number: null, status: "draft" })
    for (const words of ["Issue invoice", "Discard draft"]) expect(html).toContain(words)
    for (const words of ["Record a payment", "Download PDF"]) expect(html).not.toContain(words)
  })

  it("offers the ticket to an administrator, and to staff on a draft", async () => {
    vi.mocked(currentRole).mockResolvedValue("admin")
    expect(await page(invoice)).toContain("Switch to receipt")
    vi.mocked(currentRole).mockResolvedValue("staff")
    expect(await page({ ...invoice, number: null, status: "draft" })).toContain("Switch to receipt")
  })
})

describe("the money of an invoice", () => {
  const removed = {
    id: "x-1", action: "removed", kind: "payment", amount: 60, method: "cash", reference: null, paidAt: "2027-01-06T10:00:00Z",
    correctedAt: "2027-01-08T10:00:00Z", recordedBy: null, correctedBy: { id: "u-1", email: "staff@hscowork.com" },
  } as const

  it("links to its payments, over all the days they can be on", async () => {
    const html = await page({ ...invoice, paid: 50 })
    expect(html).toMatch(/<a[^>]*href="\/billing\/payments\?name=HS-2027-0042&amp;from=2026-01-01&amp;to=\d{4}-\d\d-\d\d"[^>]*>See its payments<\/a>/)
    expect(await page(invoice)).not.toContain("See its payments")
  })

  it("lists what was corrected, with the old values and by whom", async () => {
    const html = await page({ ...invoice, paymentCorrections: [removed, { ...removed, id: "x-2", action: "changed", amount: 119, correctedBy: null }] })
    expect(html).toContain("Corrected payments")
    expect(html).toContain("60 TND, cash, 6 Jan 2027: removed by staff on 8 Jan 2027")
    expect(html).toContain("119 TND, cash, 6 Jan 2027: changed on 8 Jan 2027")
  })

  it("calls them refunds on a credit note, and says nothing when nothing was corrected", async () => {
    expect(await page({ ...invoice, totalTtc: -119, paymentCorrections: [{ ...removed, kind: "refund" }] })).toContain("Corrected refunds")
    expect(await page({ ...invoice, paymentCorrections: [] })).not.toContain("Corrected")
  })
})
