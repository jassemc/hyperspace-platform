import { text } from "node:stream/consumers"
import { prerenderToNodeStream } from "react-dom/static"
import { beforeEach, expect, it, vi } from "vitest"
import { isAdmin } from "@/lib/auth/role"
import { noLocationYet } from "@/lib/locations"
import { InTheSpace } from "./in-the-space"
import { loadOccupancy } from "./today-data"

vi.mock("@/lib/auth/role", () => ({ isAdmin: vi.fn() }))
vi.mock("@/lib/locations", () => ({ noLocationYet: vi.fn() }))
vi.mock("@/app/booking/checkins/checkout-button", () => ({ CheckoutButton: () => null }))
vi.mock("./today-data", () => ({
  loadDay: async () => ({ location: null, timeZone: "Africa/Tunis", date: "2026-10-15" }),
  loadOpenCheckins: async () => ({ results: [], meta: { itemCount: 0 } }),
  loadOccupancy: vi.fn(),
}))

const FAILED = "Could not load how full it was today."
const open = async () => text((await prerenderToNodeStream(<InTheSpace />)).prelude)

beforeEach(() => {
  vi.mocked(isAdmin).mockResolvedValue(true)
  vi.mocked(loadOccupancy).mockResolvedValue(null)
  vi.mocked(noLocationYet).mockResolvedValue(true)
})

it("leads an administrator to the locations when there is none yet", async () => {
  const markup = await open()
  expect(markup).toContain("No location yet.")
  expect(markup).toMatch(/<a [^>]*href="\/settings\/locations"[^>]*>Add one in Settings<\/a>/)
  expect(markup).not.toContain(FAILED)
})

it("does not ask others to add what only an administrator can", async () => {
  vi.mocked(isAdmin).mockResolvedValue(false)
  const markup = await open()
  expect(markup).toContain("No location yet. An administrator can add one in Settings.")
  expect(markup).not.toContain("/settings/locations")
})

it("still says so when the hours could not be loaded", async () => {
  vi.mocked(noLocationYet).mockResolvedValue(false)
  const markup = await open()
  expect(markup).toContain(FAILED)
  expect(markup).not.toContain("No location yet")
})

it("says neither when the hours did load", async () => {
  vi.mocked(loadOccupancy).mockResolvedValue([])
  expect(await open()).not.toMatch(/No location yet|Could not load/)
})
