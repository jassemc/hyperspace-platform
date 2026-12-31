import { FormError, text } from "@/lib/action-state"
import type { DiscountDto, GivenDiscountDto, MembershipDiscountDto } from "@/lib/service/HsService"

/** A discount given in a form, with the last day it counts; "" is none. */
export interface ChosenDiscount {
  discountId: string
  lastDay: string
}

/** One a membership keeps, beside those that are given. */
export type KeptDiscount = Pick<MembershipDiscountDto, "discountId" | "code" | "kind" | "combinable">

/** What the list of chosen discounts says about itself, or null. */
export function discountsMessage({
  plan,
  loading,
  failed,
  offered,
  taken,
  chosen,
  problem,
}: {
  /** "none" where staff still have to choose it. */
  plan: "chosen" | "none" | "loading" | "failed"
  loading: boolean
  failed: boolean
  /** How many there are of each. */
  offered: number
  taken: number
  chosen: number
  problem: string | null
}): string | null {
  if (failed) return "The discounts could not be loaded. Close the form and open it again to use one."
  if (plan === "failed") return "The plan could not be loaded. Close the form and open it again to give a discount."
  if (plan === "none") return "Choose a plan first."
  if (loading || plan === "loading") return "Loading…"
  if (offered === 0) return `There is no ${taken > 0 ? "other " : ""}discount for this plan.`
  return chosen === 0 ? "None yet." : problem
}

/** Why these cannot be given together, or null. The API refuses the same. */
export function discountsProblem(
  offered: DiscountDto[],
  chosen: ChosenDiscount[],
  { beside = [], firstDay = "" }: { beside?: KeptDiscount[]; firstDay?: string } = {}
): string | null {
  const given = chosen.flatMap(({ discountId, lastDay }) => {
    const discount = offered.find(({ id }) => id === discountId)
    return discount ? [{ discountId, lastDay, code: discount.code, kind: discount.kind, combinable: discount.combinable, isNew: true }] : []
  })
  const late = given.find(({ lastDay }) => lastDay && lastDay < firstDay)
  if (late) return `The last day of ${late.code} is before the first day.`

  const kept = beside
    // Given again, it takes the place of the one before.
    .filter(({ discountId }) => !given.some((other) => other.discountId === discountId))
    .map((discount) => ({ ...discount, isNew: false }))
  const together = [...kept, ...given].filter(({ kind }) => kind === "plan")
  for (const [at, one] of together.entries()) {
    const other = together.slice(at + 1).find((next) => (one.isNew || next.isNew) && !(one.combinable && next.combinable))
    if (other) return one.combinable ? `${other.code} cannot be combined with ${one.code}.` : `${one.code} cannot be combined with ${other.code}.`
  }
  return null
}

/** The chosen ones as the API takes them. */
export const givenDiscounts = (chosen: ChosenDiscount[]): GivenDiscountDto[] =>
  chosen.map(({ discountId, lastDay }) => ({ discountId, ...(lastDay && { lastDay }) }))

/** What `DiscountsField` posts. */
export function postedDiscounts(formData: FormData): GivenDiscountDto[] {
  const raw = text(formData, "discounts")
  if (raw === undefined) return []
  try {
    return JSON.parse(raw) as GivenDiscountDto[]
  } catch {
    throw new FormError("The discounts could not be read. Close the form and open it again.")
  }
}
