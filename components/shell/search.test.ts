import { describe, expect, it, vi } from "vitest"
import { matchingInvoices, runSearch } from "./search"

const hit = { id: "1", title: "Ines Mabrouk", detail: "ines@example.tn" }

describe("runSearch", () => {
  it("asks nothing for fewer than two characters", async () => {
    const load = vi.fn().mockResolvedValue([hit])

    expect(await runSearch(" i ", [{ label: "Members", load }])).toEqual([])
    expect(load).not.toHaveBeenCalled()
  })

  it("trims the term and keeps the groups in order", async () => {
    const load = vi.fn().mockResolvedValue([hit])

    const groups = await runSearch(" ines ", [
      { label: "Members", load },
      { label: "Companies", load: async () => [] },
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
      { label: "Members", load: async () => [hit] },
      { label: "Invoices", load: () => Promise.reject(new Error("down")) },
    ])

    expect(groups).toEqual([
      { label: "Members", hits: [hit] },
      { label: "Invoices", hits: null },
    ])
  })
})

describe("matchingInvoices", () => {
  const invoices = [{ number: "HS-2026-0001" }, { number: "HS-2026-0012" }, { number: null }]

  it("keeps only the invoices whose number contains the text", () => {
    expect(matchingInvoices(invoices, "hs-2026-0012")).toEqual([{ number: "HS-2026-0012" }])
  })

  it("finds nothing for a customer's name rather than listing the latest invoices", () => {
    expect(matchingInvoices(invoices, "medina")).toEqual([])
  })

  it("shows at most five", () => {
    expect(matchingInvoices(Array.from({ length: 9 }, (_, i) => ({ number: `HS-${i}` })), "hs")).toHaveLength(5)
  })
})
