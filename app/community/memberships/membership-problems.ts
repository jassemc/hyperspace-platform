import type { ActionState } from "@/lib/action-state"

/** What a refused membership means to the person at the desk. */
export const MEMBERSHIP_PROBLEMS: Record<string, string> = {
  customer_required: "Choose a customer first.",
  plan_archived: "That plan is no longer sold. Choose another one.",
  membership_before_company_start: "The membership cannot start before the company became a customer. Choose a later day.",
  membership_end_before_start: "The last day is before the first day.",
  cancelled_membership_needs_end: "A cancelled membership must keep a last day.",
  extra_not_on_plan: "One of the extras is no longer offered with this plan. Close the form and open it again.",
  membership_not_found: "This membership no longer exists.",
}

/** A refused discount in words of the desk. The API names the codes in quotes. */
export function withDiscountWords<S extends ActionState>(state: S): S {
  const reason = state.error ?? ""
  const [code, other] = [...reason.matchAll(/"([^"]+)"/g)].map(([, name]) => name)
  // One name of the API for many reasons, told apart by its sentence.
  const lastDayOver = reason.startsWith("The last day of")
  const words: Record<string, string> = {
    discounts_not_combinable: code && other ? `${code} cannot be combined with ${other}.` : "These discounts cannot be combined.",
    discount_already_given: `${code ?? "One of the discounts"} is on this membership already.`,
    discount_not_eligible: lastDayOver
      ? `The last day of ${code ?? "a discount"} is over. Choose a later one.`
      : `${code ?? "One of the discounts"} cannot be used for this membership. Take it off and try again.`,
    membership_has_several_discounts: "This membership has several discounts. Reload the page and try again.",
  }
  const error = words[state.problemType ?? ""]
  return error ? { ...state, error } : state
}
