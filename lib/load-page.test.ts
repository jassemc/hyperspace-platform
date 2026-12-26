import { afterEach, describe, expect, it, vi } from "vitest"
import { loadPage } from "./load-page"

afterEach(() => vi.restoreAllMocks())

describe("loadPage", () => {
  it("gives the rows and the total", async () => {
    const page = { results: [{ id: "a" }], meta: { totalItems: 7 } }
    expect(await loadPage("rows", Promise.resolve(page))).toEqual({ results: [{ id: "a" }], total: 7 })
  })

  it("gives no rows for an empty list", async () => {
    expect(await loadPage("rows", Promise.resolve({ results: [], meta: { totalItems: 0 } }))).toEqual({
      results: [],
      total: 0,
    })
  })

  it("gives null, not an empty list, when the request fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(await loadPage("rows", Promise.reject(new Error("down")))).toEqual({ results: null, total: 0 })
  })
})
