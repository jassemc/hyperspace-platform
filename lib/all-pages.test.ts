import { describe, expect, it, vi } from "vitest"
import { allPages } from "@/lib/all-pages"

const source = (count: number) =>
  vi.fn(async ({ limit, offset }: { limit: number; offset: number }) => ({
    results: Array.from({ length: count }, (_, i) => i).slice(offset, offset + limit),
    meta: { totalItems: count },
  }))

describe("allPages", () => {
  it("reads past the first hundred", async () => {
    const load = source(250)
    expect(await allPages<number>(load)).toHaveLength(250)
    expect(load.mock.calls.map(([page]) => page)).toEqual([
      { limit: 100, offset: 0 },
      { limit: 100, offset: 100 },
      { limit: 100, offset: 200 },
    ])
  })

  it("asks once when everything fits", async () => {
    const load = source(100)
    await allPages(load)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("stops on an empty page even if the total says more", async () => {
    const load = vi.fn(async () => ({ results: [], meta: { totalItems: 5 } }))
    expect(await allPages(load)).toEqual([])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("refuses to return a partial list", async () => {
    await expect(allPages(source(300), 2)).rejects.toThrow("more than 2 pages")
  })
})
