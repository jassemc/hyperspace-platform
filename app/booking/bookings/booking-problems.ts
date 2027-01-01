import { EMAIL_TAKEN } from "@/components/form/new-person"
import type { ActionState } from "@/lib/action-state"
import { PROBLEMS } from "./booking-rules"

const CLOSED_ROOM = "This room cannot be booked right now."
const GONE = "This booking, room or customer no longer exists. Reload the page."

/** The API's refusals of a new or changed booking, in the words of the front desk. */
export const BOOKING_FORM_PROBLEMS: Record<string, string> = {
  ...PROBLEMS,
  booking_conflict: "That time was just taken. Pick another time or another room.",
  room_blocked: "The room is blocked at this time. Pick another time, or remove the block on the card of the room.",
  member_email_taken: EMAIL_TAKEN,
  booking_already_cancelled: "This booking was cancelled in the meantime. Reload to see how it stands now.",
  // A new time, extras or discount together with a no-show mark, or after one.
  booking_not_reschedulable: "The time, extras and discount of a no-show cannot be changed. Its title and notes can.",
  outside_booking_times: "The room is not open at this time. Choose another time.",
  duration_out_of_bounds: "This room cannot be booked for that long, or that short. Change the times.",
  resource_unavailable: CLOSED_ROOM,
  resource_not_bookable: CLOSED_ROOM,
  resource_rate_missing: "This room has no price for this length of time. An administrator adds it under Rooms.",
  extra_not_offered: "One of the extras is not offered with this room. Take it off.",
  booking_free_at_confirm: "This booking still waits for an answer. Choose free or paid when you confirm it.",
  booking_not_found: GONE,
  resource_not_found: GONE,
  member_not_found: GONE,
  company_not_found: GONE,
}

/** The API answers a voucher that changed meanwhile as it does a time that was taken: only its sentence tells. */
export const withVoucherChange = <S extends ActionState>(state: S): S =>
  state.problemType === "booking_conflict" && state.error?.includes("voucher") ? { ...state, problemType: "voucher_changed" } : state

/** What the form marks wrong about the time, when it would be sent: an edit sends only a time that moved. */
export const blockingProblem = (problem: string | null, { editing, timesChanged }: { editing: boolean; timesChanged: boolean }): string | null =>
  editing && !timesChanged ? null : problem
