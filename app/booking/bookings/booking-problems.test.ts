import { describe, expect, it } from "vitest"
import { blockingProblem, BOOKING_DOUBTS, BOOKING_FORM_PROBLEMS, withVoucherSentence } from "./booking-problems"

const REFUSALS = [
  "booking_conflict", "room_blocked", "member_email_taken", "booking_already_cancelled", "booking_not_reschedulable",
  "outside_booking_times", "duration_out_of_bounds", "resource_unavailable", "resource_not_bookable", "resource_rate_missing",
  "extra_not_offered", "discount_not_eligible", "discount_code_invalid", "discount_not_found", "no_show_before_start",
  "voucher_not_found", "voucher_wrong_kind", "voucher_at_confirm", "voucher_changed", "discount_or_voucher",
  "booking_credits_unchanged", "booking_credits_fixed", "booking_not_found", "resource_not_found", "member_not_found", "company_not_found",
]

describe("a refused booking", () => {
  it.each(REFUSALS)("has plain words for %s", (code) => {
    expect(BOOKING_FORM_PROBLEMS[code]).toMatch(/^[A-Z].*\.$/)
    expect(BOOKING_FORM_PROBLEMS[code]).not.toMatch(/resource|_|[0-9a-f]{8}-/i)
  })
})

describe("withVoucherSentence", () => {
  it("shows what the API says about a voucher that stopped working", () => {
    const error = "Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership"
    for (const problemType of ["voucher_used", "voucher_expired", "voucher_cancelled"]) {
      expect(withVoucherSentence({ success: false, problemType, error }).error).toBe(`${error}.`)
      expect(BOOKING_FORM_PROBLEMS).not.toHaveProperty(problemType)
    }
    const other = { success: false, problemType: "room_blocked", error: "x" }
    expect(withVoucherSentence(other)).toBe(other)
  })
})

describe("the doubts after a save without an answer", () => {
  it("send staff to the bookings, and never to another time", () => {
    for (const words of Object.values(BOOKING_DOUBTS).flatMap((doubts) => Object.values(doubts))) expect(words).toMatch(/may be (saved|confirmed) already/)
    expect(Object.keys(BOOKING_DOUBTS.create)).toEqual(["booking_conflict", "voucher_used", "member_email_taken"])
  })
})

describe("blockingProblem", () => {
  const closed = "The room is closed that day. Choose another day."
  it("stops a new booking, and an edit that moves the time", () => {
    expect(blockingProblem(closed, { editing: false, timesChanged: true })).toBe(closed)
    expect(blockingProblem(closed, { editing: true, timesChanged: true })).toBe(closed)
  })
  it("lets an edit through that leaves the time alone, such as its notes", () => {
    expect(blockingProblem(closed, { editing: true, timesChanged: false })).toBeNull()
  })
  it("has nothing to stop at a good time", () => {
    expect(blockingProblem(null, { editing: false, timesChanged: true })).toBeNull()
  })
})
