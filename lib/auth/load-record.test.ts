import { afterEach, describe, expect, it, vi } from "vitest"
import { loadRecord } from "./load-or-null"

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found page")
  },
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`)
  },
}))

afterEach(() => vi.restoreAllMocks())

describe("loadRecord", () => {
  it("returns the record", async () => {
    expect(await loadRecord("member", Promise.resolve({ id: "a" }))).toEqual({ id: "a" })
  })

  it.each([400, 404, 422])("shows the not-found page for a %i", async (status) => {
    await expect(loadRecord("member", Promise.reject({ status }))).rejects.toThrow("not found page")
  })

  it("returns null, not not-found, when the API is down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(await loadRecord("member", Promise.reject({ status: 500 }))).toBeNull()
    expect(await loadRecord("member", Promise.reject(new TypeError("fetch failed")))).toBeNull()
  })
})
