import { dayWords, cycleMonthsOf } from "./membership-value"
import type { DiscountDto, MembershipDto, MembershipNextBillDto } from "@/lib/service/HsService"

const isSoldOnce = (membership: MembershipDto): boolean => cycleMonthsOf(membership) === null

/** The ids of its discounts that cannot be given again. Free time can be earned twice. */
export const takenDiscounts = ({ discounts }: Pick<MembershipDto, "discounts">): string[] =>
  discounts.flatMap(({ discountId, freeCount }) => (discountId && !freeCount ? [discountId] : []))

/** Of the discounts that fit the plan, those this membership can still be given. */
export function addableDiscounts(fitting: DiscountDto[], membership: MembershipDto): DiscountDto[] {
  // The only bill of a plan sold once is made, so only one for rooms can still count.
  const once = isSoldOnce(membership)
  const taken = takenDiscounts(membership)
  return fitting.filter(({ id, kind }) => !taken.includes(id) && (!once || kind === "resource_rate"))
}

/** A discount off the plan whose last day comes before the next bill takes nothing off. */
const isOverBefore = ({ kind }: Pick<DiscountDto, "kind">, lastDay: string, { startsAt }: Pick<MembershipNextBillDto, "startsAt">): boolean =>
  kind === "plan" && lastDay !== "" && lastDay < startsAt

/** From when one more discount counts; nothing when `lastDayHint` says that it will not. */
export function addedDiscountWords(membership: MembershipDto, chosen: Pick<DiscountDto, "kind"> | undefined, lastDay = ""): string | undefined {
  if (isSoldOnce(membership)) {
    return "This plan is sold once and its only bill is made, so only a discount on room bookings can still count."
  }
  if (chosen?.kind === "resource_rate") return "New room bookings get it. Bookings already made stay."
  if (membership.nextBill === null) return "No further bill will come, so only a discount on room bookings can still count."
  if (chosen && membership.nextBill && isOverBefore(chosen, lastDay, membership.nextBill)) return undefined
  return chosen ? "It counts from the next bill on. Bills already made stay." : "Bills and bookings already made stay."
}

/** Why a discount off the plan with this last day takes nothing off; nothing when it does. */
export function lastDayHint(
  discount: Pick<DiscountDto, "kind">,
  lastDay: string,
  nextBill: Pick<MembershipNextBillDto, "startsAt"> | null | undefined,
  today: string
): string | undefined {
  if (!nextBill || !isOverBefore(discount, lastDay, nextBill)) return undefined
  return `The next bill is on ${dayWords(nextBill.startsAt, today)}, so it will not count.`
}
