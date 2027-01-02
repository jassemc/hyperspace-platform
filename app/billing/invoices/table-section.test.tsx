import { beforeEach, expect, it, vi } from "vitest"
import { getInvoiceCounts, getListInvoices } from "@/lib/service"
import { InvoiceTableSection } from "./table-section"

vi.mock("@/lib/service", () => ({ getListInvoices: vi.fn(), getInvoiceCounts: vi.fn() }))
vi.mock("@/lib/auth/role", () => ({ currentRole: vi.fn(async () => "staff") }))
vi.mock("./invoice-table", () => ({ InvoiceTable: () => null }))

beforeEach(() => {
  vi.mocked(getListInvoices).mockReset().mockResolvedValue({ results: [], meta: { totalItems: 2 } } as never)
  vi.mocked(getInvoiceCounts).mockReset().mockResolvedValue({
    total: 9,
    counts: [{ key: "draft", count: 1 }, { key: "sent", count: 4 }, { key: "paid", count: 3 }, { key: "void", count: 1 }, { key: "overdue", count: 2 }],
  } as never)
})

it.each([
  [undefined, {}],
  ["draft", { status: "draft" }],
  ["overdue", { overdue: true }],
])("loads the list once and every number in one call (tab %s), without tickets", async (status, filter) => {
  const { props } = await InvoiceTableSection({ searchParams: { status, name: "ines" } })
  expect(getListInvoices).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ kind: "invoice", q: "ines", ...filter }))
  expect(getInvoiceCounts).toHaveBeenCalledExactlyOnceWith({ kind: "invoice", q: "ines" })
  expect(props.allCount).toBe(9)
  expect(props.counts).toEqual({ draft: 1, sent: 4, overdue: 2, paid: 3, void: 1 })
})

it("still shows the list when the numbers could not be loaded", async () => {
  vi.mocked(getInvoiceCounts).mockRejectedValue(new Error("down"))
  const { props } = await InvoiceTableSection({ searchParams: {} })
  expect(props.data).toEqual([])
  expect(props.allCount).toBeUndefined()
  expect(props.counts?.sent).toBeUndefined()
})
