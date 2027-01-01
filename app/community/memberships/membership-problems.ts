import type { ActionState } from "@/lib/action-state"

/** Said when a save was sent and the connection dropped. */
export const NO_ANSWER = "No answer came back, so this may or may not be saved. Reload the page before you try again."

const MAY_BE_SAVED = "This voucher was just used, so the sale may be saved already. Look at the person’s page first."
const CLOSED_BY_IT = "This opportunity is closed now, so the sale may be saved already. Look at the person’s page first."
export const CHANGE_MAY_BE_SAVED = "This voucher was just used, so the change may be saved already. Reload the page first."

/**
 * After a save without a clear answer, a used voucher or a closed opportunity can mean that it went
 * through. The doubt goes on with every further try of the same form.
 */
export function keepDoubt<S extends ActionState>(state: S, unsure: boolean | undefined, words = MAY_BE_SAVED): S {
  if (!unsure || state.success) return state
  const doubts: Record<string, string> = { voucher_used: words, opportunity_already_closed: CLOSED_BY_IT }
  const error = doubts[state.problemType ?? ""]
  return { ...state, unsure: true, ...(error && { error }) }
}

/** Why there is no price. After an unclear save, that save may be the reason. */
export const priceError = ({ error, problemType }: { error: string | null; problemType?: string }, unsure: boolean | undefined): string | null =>
  error && (keepDoubt({ error, problemType }, unsure).error ?? null)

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

/** `discount_not_eligible` stands for many reasons, which only the API's sentence tells apart. */
function notEligible(reason: string, code: string | undefined, plan: string | undefined, advice: string): string {
  // The API names a voucher as people read it.
  if (reason.startsWith("Voucher ")) return `${reason}.`
  const name = code ?? "One of the discounts"
  if (reason.startsWith("The last day of")) return `The last day of ${code ?? "a discount"} is over. Choose a later one.`
  if (reason.includes("moves to")) {
    return `This membership moves to ${plan ?? "another plan"}, and ${name} is not for that plan. Choose another one, or drop the planned change first.`
  }
  if (reason.includes("would change nothing")) return `This plan is sold once and its only bill is made, so ${name} would take nothing off.`
  return `${name} cannot be used for this membership. ${advice}`
}

/** A refused discount in words of the desk. The API names the codes in quotes. */
export function withDiscountWords<S extends ActionState>(state: S, advice = "Take it off and try again."): S {
  const reason = state.error ?? ""
  const [code, other] = [...reason.matchAll(/"([^"]+)"/g)].map(([, name]) => name)
  const words: Record<string, string> = {
    discounts_not_combinable: code && other ? `${code} cannot be combined with ${other}.` : "These discounts cannot be combined.",
    discount_already_given: `${code ?? "One of the discounts"} is on this membership already.`,
    discount_not_eligible: notEligible(reason, code, other, advice),
    discount_not_found: "A chosen discount no longer exists. Close the form and open it again.",
    voucher_not_found: "This code does not exist.",
    voucher_used: reason && `${reason}.`,
    voucher_expired: reason && `${reason}.`,
    voucher_cancelled: reason && `${reason}.`,
    voucher_wrong_kind: reason && `${reason}.`,
    membership_discount_not_found: "A discount is no longer on this membership. Reload the page.",
  }
  const error = words[state.problemType ?? ""]
  return error ? { ...state, error } : state
}

const DISCOUNT_CHANGE_PROBLEMS: Record<string, string> = {
  membership_not_found: "This membership no longer exists.",
  membership_ended: "This membership is cancelled or has ended, so its discounts can no longer change.",
  membership_sold_once: "This plan is sold once and its only bill has this discount, so it stays.",
}

/** The same for one discount given to a membership that runs, or taken off it. */
export function withDiscountChangeWords<S extends ActionState>(state: S): S {
  const error = DISCOUNT_CHANGE_PROBLEMS[state.problemType ?? ""]
  return error ? { ...state, error } : withDiscountWords(state, "Choose another one.")
}
