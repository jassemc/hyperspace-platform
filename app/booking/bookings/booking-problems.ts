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

const STOPPED = ["voucher_used", "voucher_expired", "voucher_cancelled"]

/** What the API says about a voucher that works no more, with its day, as a sentence. */
export const withVoucherSentence = <S extends ActionState>(state: S): S =>
  state.error && STOPPED.includes(state.problemType ?? "") ? { ...state, error: `${state.error.replace(/\.$/, "")}.` } : state

const LOOK_FIRST = "so the booking may be saved already. Look at the bookings first."

/** What these refusals can mean after a try without a clear answer, which may have saved it. */
export const BOOKING_DOUBTS = {
  create: {
    booking_conflict: `This time is taken now, maybe by this booking, ${LOOK_FIRST}`,
    voucher_used: `This voucher was just used, ${LOOK_FIRST}`,
    member_email_taken: `This person was just added, ${LOOK_FIRST}`,
  },
  // Its own time and its own voucher never stand in the way of an edit, unless it changed meanwhile.
  update: {
    voucher_used: "This voucher was just used, so the changes may be saved already. Close the form and look at the booking first.",
    voucher_changed: "The voucher of this booking just changed, so the changes may be saved already. Close the form and look at the booking first.",
  },
  confirm: {
    booking_not_pending: "This booking is not waiting any more, so it may be confirmed already. Look at it first.",
    voucher_used: "This voucher was just used, so the booking may be confirmed already. Look at it first.",
  },
} satisfies Record<string, Record<string, string>>

/** What the form marks wrong about the time, when it would be sent: an edit sends only a time that moved. */
export const blockingProblem = (problem: string | null, { editing, timesChanged }: { editing: boolean; timesChanged: boolean }): string | null =>
  editing && !timesChanged ? null : problem
