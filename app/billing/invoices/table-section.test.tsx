import { expect, it, vi } from "vitest"
import { getListInvoices } from "@/lib/service"
import { InvoiceTableSection } from "./table-section"

vi.mock("@/lib/service", () => ({ getListInvoices: vi.fn() }))
vi.mock("@/lib/auth/role", () => ({ currentRole: vi.fn(async () => "staff") }))
vi.mock("./invoice-table", () => ({ InvoiceTable: () => null }))

it.each([undefined, "draft", "sent", "overdue", "paid", "void"])("leaves tickets out of the tab %s and of every count", async (status) => {
  vi.mocked(getListInvoices).mockReset().mockResolvedValue({ results: [], meta: { totalItems: 0 } } as never)
  await InvoiceTableSection({ searchParams: { status } })
  // The list on screen, and a count for each of the five other tabs.
  expect(getListInvoices).toHaveBeenCalledTimes(6)
  for (const [query] of vi.mocked(getListInvoices).mock.calls) expect(query).toMatchObject({ kind: "invoice" })
})
