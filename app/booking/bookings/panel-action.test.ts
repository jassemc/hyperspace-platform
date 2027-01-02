import { beforeEach, expect, it, vi } from "vitest"
import { getBookingDetails } from "@/lib/service"
import { getBookingPanelAction } from "./actions"

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
// Nothing else is here: a second call to the API would throw.
vi.mock("@/lib/service", () => ({ getBookingDetails: vi.fn() }))

const details = {
  id: "b-1",
  // 00:30 of the 6th in Tunis.
  startsAt: "2027-01-05T23:30:00Z",
  member: { id: "m-1", fullName: "Sami Ben Ali", phone: "+21622123456" },
  request: null,
  day: {
    timezone: "Africa/Tunis",
    resources: [
      {
        resource: { id: "r-1", name: "Alpha Room" },
        days: [{ date: "2027-01-06", windows: [{ open: "08:00", close: "18:00" }] }],
        blocks: [],
        closures: [],
      },
    ],
  },
}

// In braces: vitest calls what this returns after the test.
beforeEach(() => {
  vi.mocked(getBookingDetails).mockReset()
})

it("reads the panel of a booking in one call, with the day of its room", async () => {
  vi.mocked(getBookingDetails).mockResolvedValue(details as never)
  const panel = await getBookingPanelAction("b-1")
  expect(getBookingDetails).toHaveBeenCalledExactlyOnceWith("b-1")
  expect(panel?.details).toBe(details)
  expect(panel?.typed).toBeNull()
  expect(panel?.day).toMatchObject({ timeZone: "Africa/Tunis", closed: false, rooms: [{ id: "r-1" }] })
  expect(panel?.day.startMs).toBe(Date.parse("2027-01-06T07:00:00Z"))
})

it("says what was typed with the request where it differs from the customer", async () => {
  const request = { id: "o-1", contactName: "sami ben ali", contactPhone: "+21699000000", contactCompany: "Acme" }
  vi.mocked(getBookingDetails).mockResolvedValue({ ...details, request } as never)
  expect((await getBookingPanelAction("b-1"))?.typed).toEqual({ name: null, phone: "+21699000000", company: "Acme" })
})

it("is null when the booking could not be read", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.mocked(getBookingDetails).mockRejectedValue(new Error("down"))
  expect(await getBookingPanelAction("b-1")).toBeNull()
})
