import { describe, expect, it } from "vitest"
import type { CoverableBookingDto } from "@/lib/service/HsService"
import { chosenBookings, creditBookingOptions, postedBookings } from "./credit-booking-options"

const booking = (bookingId: string, over: Partial<CoverableBookingDto> = {}): CoverableBookingDto => ({
  bookingId,
  resourceName: "Carthage Room",
  startsAt: "2099-01-05T09:30:00.000Z",
  endsAt: "2099-01-05T10:30:00.000Z",
  credits: 1,
  savingHt: 20,
  ...over,
})

describe("creditBookingOptions", () => {
  it("names the room, the time, the credits and the saving", () => {
    expect(creditBookingOptions([booking("a")], [])).toEqual([
      { value: "a", label: "Carthage Room, Mon 5 Jan 2099, 10:30 to 11:30", detail: "Uses 1 hour of credits, 20 TND less" },
    ])
  })

  it.each([
    [{ credits: 2.5, savingHt: 50 }, [], "Uses 2.5 hours of credits, 50 TND less"],
    [{ credits: 1, savingHt: 0 }, [], "Uses 1 hour of credits"],
    [{ credits: 0, savingHt: 0 }, [], "No credits left for this one"],
    [{ credits: 0, savingHt: 0 }, ["a"], "Keeps its price"],
    // Just unticked: the new figures are still on their way.
    [{ credits: 1, savingHt: 20 }, ["a"], "Keeps its price"],
  ])("%j left out %j reads %j", (over, leftOut, detail) => {
    expect(creditBookingOptions([booking("a", over)], leftOut)[0].detail).toBe(detail)
  })
})

describe("chosenBookings", () => {
  it("is all of them but the ones left out", () => {
    expect(chosenBookings([booking("a"), booking("b"), booking("c")], ["b", "gone"])).toEqual(["a", "c"])
  })
})

describe("postedBookings", () => {
  it("is the ticked ones, or nothing at all", () => {
    const form = new FormData()
    expect(postedBookings(form)).toBeUndefined()
    form.append("creditBookingIds", "a")
    form.append("creditBookingIds", "b")
    expect(postedBookings(form)).toEqual(["a", "b"])
  })
})
