import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { BookingDto } from "@/lib/service/HsService"
import { holdLapsed } from "./booking-status"
import { HoldLapsed } from "./hold-lapsed"

const now = new Date("2026-12-28T12:00:00Z")
const changed = (hoursAgo: number, status: BookingDto["status"] = "pending") => ({
  status,
  updatedAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
})

describe("holdLapsed", () => {
  it("is when nobody answered a request for 72 hours", () => {
    expect(holdLapsed(changed(73), now)).toBe(true)
    expect(holdLapsed(changed(72), now)).toBe(true)
    expect(holdLapsed(changed(71), now)).toBe(false)
  })
  it("is never for a booking that was answered", () => {
    expect(holdLapsed(changed(100, "confirmed"), now)).toBe(false)
    expect(holdLapsed(changed(100, "cancelled"), now)).toBe(false)
  })
})

describe("HoldLapsed", () => {
  it("says so on such a request, and why", () => {
    const html = renderToStaticMarkup(<HoldLapsed booking={changed(73)} now={now} />)
    expect(html).toContain("No longer holds the time")
    expect(html).toContain("Asked more than 72 hours ago. Others can book this time. It can still be confirmed while the time is free.")
  })
  it("says nothing on any other", () => {
    expect(renderToStaticMarkup(<HoldLapsed booking={changed(71)} now={now} />)).toBe("")
  })
})
