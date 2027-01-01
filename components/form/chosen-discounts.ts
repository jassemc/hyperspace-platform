import { FormError, text } from "@/lib/action-state"
import type { DiscountDto, GivenDiscountDto, MembershipDiscountDto, PlanDto, VoucherDto } from "@/lib/service/HsService"

/** A discount given in a form, or a voucher for one, with the last day it counts; "" is none. */
export type ChosenDiscount = { discountId: string; lastDay: string } | { voucher: VoucherDto; lastDay: string }

/** What a typed code stands for. */
export type FoundCode = { voucher: VoucherDto } | { discount: DiscountDto }

type SoldPlan = Pick<PlanDto, "id" | "kind">

export const chosenId = (one: ChosenDiscount): string => ("voucher" in one ? one.voucher.id : one.discountId)

/** What one in the form gives, from the discount or from the voucher's own copy of it. */
export interface ChosenTerms
  extends Pick<DiscountDto, "code" | "name" | "kind" | "percentOff" | "amountOffHt" | "freeCount" | "freeUnit" | "durationCycles" | "combinable"> {
  discountId: string | null
  voucherCode: string | null
}

/** Undefined for a discount that is not offered any more. */
export function chosenTerms(one: ChosenDiscount, offered: DiscountDto[]): ChosenTerms | undefined {
  if ("voucher" in one) {
    const { code: voucherCode, discountCode: code, discountName: name, ...terms } = one.voucher
    return { ...terms, code, name, voucherCode }
  }
  const discount = offered.find(({ id }) => id === one.discountId)
  return discount && { ...discount, discountId: discount.id, voucherCode: null }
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
  if (offered === 0 && chosen === 0) return `There is no ${taken > 0 ? "other " : ""}discount for this plan.`
  return chosen === 0 ? "None yet." : problem
}

/** Why a voucher cannot be used for this plan, or null. */
export function voucherUnfit({ code, scope, freeCount }: VoucherDto, plan: SoldPlan): string | null {
  if (!scope.all && !scope.ids.includes(plan.id)) return `Voucher ${code} is not for this plan.`
  return freeCount && plan.kind === "one_off" ? `Voucher ${code} gives free time, which a plan sold once cannot have.` : null
}

/** Free time in a room is for one booking: a membership would give it at every one. */
export const freeRoomTime = ({ code, kind, freeCount }: Pick<DiscountDto, "code" | "kind" | "freeCount">): string | null =>
  kind === "resource_rate" && freeCount ? `${code} gives free time in a room, which is for one booking.` : null

/** One that gives free time can be given again, by a voucher too. */
function givenTwice(given: ChosenTerms[], taken: string[]): string | null {
  const ids = given.map(({ discountId, freeCount }) => (freeCount ? null : discountId))
  const twice = given.find((_, at) => ids[at] && ids.indexOf(ids[at]) !== at)
  if (twice) return `${twice.code} is given twice. Take one off.`
  const again = given.find((_, at) => ids[at] && taken.includes(ids[at]))
  return again ? `${again.code} is on this membership already.` : null
}

interface Beside {
  beside?: KeptDiscount[]
  firstDay?: string
  /** The ids of discounts that cannot be given a second time. */
  taken?: string[]
  plan?: SoldPlan
}

/** Why these cannot be given together, or null. The API refuses the same. */
export function discountsProblem(offered: DiscountDto[], chosen: ChosenDiscount[], { beside = [], firstDay = "", taken = [], plan }: Beside = {}): string | null {
  for (const one of chosen) {
    const unfit = plan && "voucher" in one ? voucherUnfit(one.voucher, plan) : null
    if (unfit) return unfit
  }
  const given = chosen.flatMap((one) => {
    const terms = chosenTerms(one, offered)
    return terms ? [{ ...terms, lastDay: one.lastDay, isNew: true }] : []
  })
  const late = given.find(({ lastDay }) => lastDay && lastDay < firstDay)
  if (late) return `The last day of ${late.code} is before the first day.`
  const twice = givenTwice(given, taken)
  if (twice) return twice

  const kept = beside
    // Given again, it takes the place of the one before.
    .filter(({ discountId }) => !discountId || !given.some((other) => other.discountId === discountId))
    .map((discount) => ({ ...discount, isNew: false }))
  const together = [...kept, ...given].filter(({ kind }) => kind === "plan")
  for (const [at, one] of together.entries()) {
    const other = together.slice(at + 1).find((next) => (one.isNew || next.isNew) && !(one.combinable && next.combinable))
    if (other) return one.combinable ? `${other.code} cannot be combined with ${one.code}.` : `${one.code} cannot be combined with ${other.code}.`
  }
  return null
}

/** The chosen ones with what a code stands for, or why that cannot be added. */
export function withFound(
  chosen: ChosenDiscount[],
  found: FoundCode,
  { offered, failed = false, taken = [], plan }: { offered: DiscountDto[]; /** `offered` could not be loaded. */ failed?: boolean; taken?: string[]; plan: SoldPlan }
): { value?: ChosenDiscount[]; refused?: string } {
  const has = (id: string) => chosen.some((one) => chosenId(one) === id)
  if ("voucher" in found) {
    const { voucher } = found
    if (has(voucher.id)) return { refused: `Voucher ${voucher.code} is in the list already.` }
    const unfit = voucherUnfit(voucher, plan)
    return unfit ? { refused: unfit } : { value: [...chosen, { voucher, lastDay: "" }] }
  }
  const { id, code } = found.discount
  if (has(id)) return { refused: `${code} is in the list already.` }
  if (taken.includes(id)) return { refused: `${code} is on this membership already.` }
  const roomTime = freeRoomTime(found.discount)
  if (roomTime) return { refused: roomTime }
  if (failed) return { refused: `${code} cannot be added, as the discounts could not be loaded. Close the form and open it again.` }
  if (!offered.some((discount) => discount.id === id)) return { refused: `${code} is not for this plan.` }
  return { value: [...chosen, { discountId: id, lastDay: "" }] }
}

/** The chosen ones as the API takes them. */
export const givenDiscounts = (chosen: ChosenDiscount[]): GivenDiscountDto[] =>
  chosen.map((one) => ({
    ...("voucher" in one ? { voucherCode: one.voucher.code } : { discountId: one.discountId }),
    ...(one.lastDay && { lastDay: one.lastDay }),
  }))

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
