import { describe, expect, it } from "vitest"
import { blockingProblem, BOOKING_FORM_PROBLEMS, withVoucherChange } from "./booking-problems"

const REFUSALS = [
  "booking_conflict", "room_blocked", "member_email_taken", "booking_already_cancelled", "booking_not_reschedulable",
  "outside_booking_times", "duration_out_of_bounds", "resource_unavailable", "resource_not_bookable", "resource_rate_missing",
  "extra_not_offered", "discount_not_eligible", "discount_code_invalid", "discount_not_found", "no_show_before_start",
  "voucher_not_found", "voucher_used", "voucher_expired", "voucher_cancelled", "voucher_wrong_kind", "voucher_at_confirm", "voucher_changed", "discount_or_voucher",
  "booking_credits_unchanged", "booking_credits_fixed", "booking_not_found", "resource_not_found", "member_not_found", "company_not_found",
]

describe("a refused booking", () => {
  it.each(REFUSALS)("has plain words for %s", (code) => {
    expect(BOOKING_FORM_PROBLEMS[code]).toMatch(/^[A-Z].*\.$/)
    expect(BOOKING_FORM_PROBLEMS[code]).not.toMatch(/resource|_|[0-9a-f]{8}-/i)
  })
})

describe("withVoucherChange", () => {
  const conflict = (error: string) => ({ success: false, problemType: "booking_conflict", error })

  it("does not call a changed voucher a taken time", () => {
    expect(withVoucherChange(conflict("The voucher of this booking changed meanwhile; try again")).problemType).toBe("voucher_changed")
    expect(withVoucherChange(conflict("The slot is taken")).problemType).toBe("booking_conflict")
    expect(withVoucherChange({ success: true })).toEqual({ success: true })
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
