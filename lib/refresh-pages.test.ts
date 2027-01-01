import { revalidatePath, revalidateTag } from "next/cache"
import { beforeEach, expect, it, vi } from "vitest"
import { refreshPages } from "./refresh-pages"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

const dropped = () => vi.mocked(revalidateTag).mock.calls.map(([tag]) => tag)

beforeEach(() => vi.clearAllMocks())

it("keeps what the menu shows when a save does not change it", () => {
  refreshPages()
  expect(dropped()).toContain("open-page")
  expect(dropped()).toContain("stats:members")
  for (const kept of ["stats:bookings", "stats:opportunities", "stats:resource-types", "stats:locations", "stats:business-settings"]) {
    expect(dropped()).not.toContain(kept)
  }
})

it("drops what the save names", () => {
  refreshPages("bookings", "opportunities")
  expect(dropped()).toEqual(expect.arrayContaining(["open-page", "stats:bookings", "stats:opportunities"]))
})

it("never goes by path, which would drop the menu too", () => {
  refreshPages("bookings")
  expect(revalidatePath).not.toHaveBeenCalled()
})
