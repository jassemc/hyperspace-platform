import { describe, expect, it } from "vitest"
import { cancelText, cancelWords, doneText, extrasChanged } from "./booking-rules"

const now = new Date("2026-12-28T12:00:00Z")
const booking = { status: "confirmed", isFree: false, startsAt: "2026-12-29T09:00:00Z" } as const
const started = { ...booking, startsAt: "2026-12-28T09:00:00Z" }

describe("cancelText", () => {
  it("speaks of the slot while the booking is still ahead", () => {
    expect(cancelText(booking, "Workshop", now)).toBe("Workshop will be released and the slot freed for others.")
  })
  it("says what happens to the money once it has started, and names the no-show", () => {
    const text = cancelText(started, "Workshop", now)
    expect(text).toContain("price is removed")
    expect(text).toContain("credits")
    expect(text).toContain("no-show")
    expect(text).not.toContain("slot")
  })
  it("speaks of no money where none was charged", () => {
    for (const none of [{ ...started, isFree: true }, { ...started, status: "pending" as const }])
      expect(cancelText(none, "Workshop", now)).toBe("Workshop has already started. Nothing was charged for it.")
  })
})

describe("cancelWords", () => {
  it("declines a booking that still waits for an answer", () => {
    expect(cancelWords("pending")).toMatchObject({ title: "Decline this booking?", button: "Decline booking" })
  })
  it("cancels one that was confirmed", () => {
    expect(cancelWords("confirmed")).toMatchObject({ title: "Cancel this booking?", button: "Cancel booking" })
  })
})

describe("extrasChanged", () => {
  it("is false for the same extras in any order", () => {
    expect(extrasChanged(["a", "b"], ["b", "a"])).toBe(false)
    expect(extrasChanged([], [])).toBe(false)
  })
  it("is true when one was added, removed or swapped", () => {
    expect(extrasChanged(["a"], ["a", "b"])).toBe(true)
    expect(extrasChanged(["a"], [])).toBe(true)
    expect(extrasChanged(["a"], ["b"])).toBe(true)
  })
})

describe("doneText", () => {
  it("names a booking by its title", () => {
    expect(doneText("Stand-up", "declined")).toBe("Stand-up declined")
  })
  it("says just booking without a title", () => {
    expect(doneText(null, "declined")).toBe("Booking declined")
    expect(doneText("", "marked as a no-show")).toBe("Booking marked as a no-show")
  })
})
