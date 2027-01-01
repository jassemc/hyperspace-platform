import type { EntitlementUsed } from "@/lib/service/HsService"
import type { VisitWindow } from "./visit-window"

/** What a refusal means while a visit is ended, corrected or deleted. */
export const VISIT_PROBLEMS: Record<string, string> = {
  already_checked_out: "They are already checked out. Close this and look at their visit.",
  checkin_still_open: "They are still checked in. Check them out instead.",
  checkout_before_checkin: "They cannot leave before they arrived.",
  checkout_in_future: "This is in the future.",
  checkin_in_future: "They cannot arrive in the future.",
  checkin_other_day: "The arrival can only be moved within the same day. For another day, delete the visit and enter it again.",
  checkin_not_found: "This visit is already deleted. Reload the page.",
}

/** What a refused check-in means, for a new visit and for one given to somebody else. */
export const CHECKIN_PROBLEMS: Record<string, string> = {
  already_checked_in: "They are already checked in. Check them out first.",
  outside_opening_hours:
    "The space is closed at that time and their plan does not cover it. Choose Visitor or Trial day to let them in anyway.",
  location_closed_today: "The space is closed that day. Choose Visitor or Trial day to let them in anyway.",
  location_required: "Say at which location. If none is offered here, close the form and open it again.",
  no_entitlement_or_credits:
    "No plan and no half-day credit covers this visit. Sell them a membership first, or choose Visitor or Trial day.",
}

/** The old visit is still there while the other person is checked in, with the credit it used. */
export const CHANGE_PERSON_PROBLEMS: Record<string, string> = {
  ...CHECKIN_PROBLEMS,
  no_entitlement_or_credits:
    "No plan and no half-day credit covers this visit. If both share a company’s credits, delete this visit first, which gives its credit back, then check the other person in. Or choose Visitor or Trial day.",
}

export type Basis = "plan" | "visitor" | "trial"

/** What "Covered by" says for a visit that is already there. */
export const basisOf = (used: EntitlementUsed): Basis => (used === "visitor" || used === "trial" ? used : "plan")

/** Only the times that changed: the form shows minutes, and the other one keeps its seconds. */
export const changedTimes = (was: VisitWindow, now: VisitWindow): Partial<VisitWindow> => ({
  ...(now.from !== was.from && { from: now.from }),
  ...(now.to !== was.to && { to: now.to }),
})
