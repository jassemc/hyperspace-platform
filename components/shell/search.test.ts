import { describe, expect, it, vi } from "vitest"
import { runSearch } from "./search"

const hit = { id: "1", title: "Ines Mabrouk", detail: "ines@example.tn", href: "/x" }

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
