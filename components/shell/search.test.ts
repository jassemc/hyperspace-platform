import { describe, expect, it, vi } from "vitest"
import { foundInvoices, runSearch } from "./search"

const hit = { id: "1", title: "Ines Mabrouk", detail: "ines@example.tn" }

describe("runSearch", () => {
  it("asks nothing for fewer than two characters", async () => {
    const load = vi.fn().mockResolvedValue({ hits: [hit] })

    expect(await runSearch(" i ", [{ label: "Members", load }])).toEqual([])
    expect(load).not.toHaveBeenCalled()
  })

  it("trims the term and keeps the groups in order", async () => {
    const load = vi.fn().mockResolvedValue({ hits: [hit] })

    const groups = await runSearch(" ines ", [
      { label: "Members", load },
      { label: "Companies", load: async () => ({ hits: [] }) },
    ])

    expect(load).toHaveBeenCalledWith("ines")
    expect(groups).toEqual([
      { label: "Members", hits: [hit] },
      { label: "Companies", hits: [] },
    ])
  })

  it("says which group failed without hiding the others", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})

    const groups = await runSearch("ines", [
      { label: "Members", load: async () => ({ hits: [hit] }) },
      { label: "Invoices", load: () => Promise.reject(new Error("down")) },
    ])

    expect(groups).toEqual([
      { label: "Members", hits: [hit] },
      { label: "Invoices", hits: null },
    ])
  })
})

describe("foundInvoices", () => {
  const invoices = [{ number: "HS-2026-0001" }, { number: "HS-2026-0012" }, { number: null }]
  const all = { results: invoices, total: 3 }

  it("keeps only the invoices whose number contains the text", () => {
    expect(foundInvoices(all, "hs-2026-0012")).toEqual({ invoices: [{ number: "HS-2026-0012" }] })
  })

  it("finds nothing for a customer's name rather than listing the latest invoices", () => {
    expect(foundInvoices(all, "medina")).toEqual({ invoices: [] })
  })

  it("shows at most five", () => {
    const results = Array.from({ length: 9 }, (_, i) => ({ number: `HS-${i}` }))
    expect(foundInvoices({ results, total: 9 }, "hs").invoices).toHaveLength(5)
  })

  it("says that older invoices were not searched when there are more", () => {
    expect(foundInvoices({ results: invoices, total: 101 }, "0099")).toEqual({
      invoices: [],
      note: "Only the latest 3 invoices were searched.",
    })
  })
})
