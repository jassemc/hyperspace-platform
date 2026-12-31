import { describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import type { InvoiceDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"

vi.mock("./invoice-row-menu", () => ({ InvoiceRowMenu: () => null }))

const ticket = {
  id: "t-1", kind: "ticket", number: "T-2027-0001", status: "paid", totalTtc: 119, paid: 119, refunded: 0,
  issuedAt: "2027-01-05", dueAt: "2027-01-05", autoRenewal: false, takenBack: { total: 0, waiting: 0 }, replacedBy: null,
} as unknown as InvoiceDto

/** One row, as the cells of the list show it. */
const row = (original: InvoiceDto) =>
  renderToStaticMarkup(
    <>
      {createColumns({ role: "staff", hideCustomer: true }).map(({ cell }, index) => (
        <div key={index}>{(cell as (context: unknown) => ReactNode)({ row: { original } })}</div>
      ))}
    </>,
  )

describe("the columns of the tickets", () => {
  const ids = (tickets: boolean) =>
    createColumns({ role: "staff", tickets }).map((column) => column.id ?? (column as { accessorKey?: string }).accessorKey)

  it("leave out what is paid and what is left, for a ticket is always paid in full", () => {
    expect(ids(true)).toEqual(["number", "billedTo", "issuedAt", "totalTtc", "status", "actions"])
    expect(ids(false)).toContain("paid")
  })
})

describe("a row of the list", () => {
  it("shows a refund ticket below zero, with its tag", () => {
    const html = row({ ...ticket, totalTtc: -119, paid: 0, refunded: 119 })
    expect(html).toContain("-119 TND TTC")
    expect(html).toContain("Refunded")
  })

  it("has no due date on a ticket, which is paid as it is made", () => {
    expect(row(ticket)).not.toContain("due ")
    expect(row({ ...ticket, kind: "invoice" })).toContain("due ")
  })

  it("links a replaced document to the new one and asks for no money", () => {
    const html = row({ ...ticket, status: "void", paid: 0, replacedBy: { id: "i-1", number: "HS-2027-0042", issuedAt: "2027-01-06" } })
    expect(html).toContain("Replaced")
    expect(html).toMatch(/by <a[^>]*href="\/billing\/invoices\/i-1"[^>]*>HS-2027-0042<\/a>/)
    expect(html).not.toContain(" left")
    expect(html).not.toContain("0 TND paid")
  })
})
