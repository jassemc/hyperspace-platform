import { describe, expect, it } from "vitest"
import { toAvailability } from "@/lib/availability"

const slot = {
  startsAt: "2026-09-14T09:00:00Z",
  endsAt: "2026-09-14T10:00:00Z",
  status: "pending",
}
const base = {
  resourceId: "r1",
  timezone: "Africa/Tunis",
  bookingMode: "hourly",
  cancellationHours: 24,
  days: [],
} as unknown as Parameters<typeof toAvailability>[0]

describe("toAvailability", () => {
  it.each(["bookings", "busy"])("reads the taken slots from `%s`", (name) => {
    expect(toAvailability({ ...base, [name]: [slot] }).bookings).toEqual([slot])
  })

  it("prefers `bookings`, even when it is empty", () => {
    const response = { ...base, bookings: [], busy: [slot] } as typeof base
    expect(toAvailability(response).bookings).toEqual([])
  })

  it("throws without either, rather than showing every slot as free", () => {
    expect(() => toAvailability(base)).toThrow("no bookings list")
  })
})
