import { describe, expect, it } from "vitest"
import { arrival, asksAboutLead, bookingMessage, cancelText, cancelWords, confirmWarning, doneText, extrasChanged, pastQuestion } from "./booking-rules"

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
    expect(text).toContain("invoice or receipt")
    expect(text).toContain("credits")
    expect(text).toContain("no-show")
    expect(text).not.toContain("slot")
  })
  it("speaks of no money where none was charged", () => {
    for (const none of [{ ...started, isFree: true }, { ...started, status: "pending" as const }])
      expect(cancelText(none, "Workshop", now)).toBe("Workshop has already started. Nothing was charged for it.")
  })
  it("says that its voucher can be used again", () => {
    const again = " Voucher K7PM-4XQ2 can then be used again, unless its last day is over."
    for (const one of [booking, started]) expect(cancelText({ ...one, voucherCode: "K7PM-4XQ2" }, "Workshop", now)).toBe(cancelText(one, "Workshop", now) + again)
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

describe("asksAboutLead", () => {
  it("asks only when a website request is declined, since only that has an open lead", () => {
    expect(asksAboutLead({ status: "pending", source: "public" })).toBe(true)
    expect(asksAboutLead({ status: "confirmed", source: "public" })).toBe(false)
    expect(asksAboutLead({ status: "pending", source: "staff" })).toBe(false)
  })
})

describe("confirmWarning", () => {
  const at = (startsAt: string, endsAt: string) => confirmWarning({ startsAt: `2026-12-28T${startsAt}Z`, endsAt: `2026-12-28T${endsAt}Z` }, now)
  it("says nothing for a time to come", () => {
    expect(at("13:00:00", "14:00:00")).toBeNull()
  })
  it("says the time has started, from its first minute", () => {
    expect(at("11:00:00", "13:00:00")).toBe("This time has already started.")
    expect(at("12:00:00", "13:00:00")).toBe("This time has already started.")
  })
  it("says the time is over", () => {
    expect(at("09:00:00", "10:00:00")).toBe("This time is already over. Confirm only if they came.")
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

describe("bookingMessage", () => {
  it("says what stands in the way of taking a no-show back", () => {
    expect(bookingMessage("no_show_undone", { problemType: "booking_conflict" }, "Failed")).toBe(
      "Someone else has the room at this time now, so this booking cannot come back.",
    )
    expect(bookingMessage("no_show_undone", { problemType: "booking_not_no_show" }, "Failed")).toMatch(/^This booking is no longer/)
  })
  it("keeps its own words for the same clash on a request", () => {
    expect(bookingMessage("confirm", { problemType: "booking_conflict" }, "Failed")).toContain("decline this one")
  })
  it("falls back to what the API says, then to its own words", () => {
    expect(bookingMessage("cancel", { problemType: "other", error: "Too late" }, "Failed")).toBe("Too late")
    expect(bookingMessage("cancel", {}, "Failed")).toBe("Failed")
  })
})

describe("pastQuestion", () => {
  const on = (startsAt: string, endsAt: string) => pastQuestion({ startsAt, endsAt }, now)?.title ?? null
  it("asks nothing about a time to come, or one that has just begun", () => {
    expect(on("2026-12-28T13:00:00Z", "2026-12-28T14:00:00Z")).toBeNull()
    expect(on("2026-12-28T11:45:00Z", "2026-12-28T13:00:00Z")).toBeNull()
  })
  it("asks once it began more than 15 minutes ago", () => {
    expect(on("2026-12-28T11:44:00Z", "2026-12-28T13:00:00Z")).toBe("Book a time that has started?")
  })
  it("asks about a time that is over, however long ago", () => {
    expect(on("2026-12-28T09:00:00Z", "2026-12-28T12:00:00Z")).toBe("Book a time that is over?")
    expect(on("2019-03-01T09:00:00Z", "2019-03-01T10:00:00Z")).toBe("Book a time that is over?")
  })
})

describe("arrival", () => {
  const on = (startsAt: string, over = {}) => arrival({ status: "confirmed", arrivedAt: null, startsAt, ...over }, now)
  it("can be marked from the day of the booking on, before it starts too", () => {
    expect(on("2026-12-28T18:00:00Z")).toBe("waiting")
    expect(on("2026-12-20T09:00:00Z")).toBe("waiting")
    expect(on("2026-12-29T09:00:00Z")).toBe("no")
  })
  it("goes by the day in Tunis, where 00:30 is the next day already", () => {
    expect(on("2026-12-28T23:30:00Z")).toBe("no")
  })
  it("knows who is here, and leaves out what is not confirmed", () => {
    expect(on("2026-12-28T09:00:00Z", { arrivedAt: "2026-12-28T09:05:00Z" })).toBe("arrived")
    for (const status of ["pending", "cancelled", "no_show"] as const) expect(on("2026-12-28T09:00:00Z", { status })).toBe("no")
  })
})
