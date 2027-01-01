import type { StatusTone } from "@/components/status-tag"
import type { DiscountDto } from "@/lib/service/HsService"
import { formatCalendarDate, formatPriceHt, todayInTunis } from "@/lib/format"

export function formatDiscountValue(d: Pick<DiscountDto, "percentOff" | "amountOffHt" | "freeCount" | "freeUnit">): string {
  if (d.freeCount && d.freeUnit) return `${d.freeCount} free ${d.freeUnit}${d.freeCount === 1 ? "" : "s"}`
  if (d.percentOff !== null && d.percentOff !== undefined) return `${d.percentOff}%`
  if (d.amountOffHt !== null && d.amountOffHt !== undefined) return `${formatPriceHt(d.amountOffHt)} off`
  return "—"
}

/** How many bills a membership discount is on, in words. */
export function lastsWords(d: Pick<DiscountDto, "durationCycles" | "freeCount">): string {
  if (d.freeCount) return "until used up"
  if (!d.durationCycles) return "always"
  return d.durationCycles === 1 ? "on one bill" : `on ${d.durationCycles} bills`
}

/** Validity window, inclusive, YYYY-MM-DD compare (business dates from the API). Any kind may carry one. */
export function isInWindow(
  d: Pick<DiscountDto, "validFrom" | "validUntil">,
  today = todayInTunis()
): boolean {
  return (!d.validFrom || d.validFrom <= today) && (!d.validUntil || d.validUntil >= today)
}

/** Whether a membership on this plan can be given it now. One for rooms goes with any plan. */
export function canBeGiven(
  d: Pick<DiscountDto, "status" | "kind" | "appliesToAll" | "planIds" | "freeCount" | "validFrom" | "validUntil">,
  planId: string | undefined,
  /** A plan sold once has no month to count free time from. */
  soldOnce: boolean,
  today = todayInTunis()
): boolean {
  if (d.status !== "active" || !isInWindow(d, today)) return false
  // Free time in a room is for one booking: a membership would give it at every one.
  if (d.kind !== "plan") return !d.freeCount
  if (soldOnce && d.freeCount) return false
  return d.appliesToAll || (planId !== undefined && d.planIds.includes(planId))
}

/** Free time in a room is for one booking, and a plan would give it at every one. A plan that has it can lose it. */
export const discountsForPlan = <T extends Pick<DiscountDto, "id" | "freeCount">>(discounts: T[], ofPlan: string[]): T[] =>
  discounts.filter(({ id, freeCount }) => !freeCount || ofPlan.includes(id))

/** When it can be given, in words. */
export function validity({ validFrom, validUntil }: Pick<DiscountDto, "validFrom" | "validUntil">): string {
  if (validFrom && validUntil) return `${formatCalendarDate(validFrom)} to ${formatCalendarDate(validUntil)}`
  if (validFrom) return `From ${formatCalendarDate(validFrom)}`
  return validUntil ? `Until ${formatCalendarDate(validUntil)}` : "Any time"
}

type DiscountState = "Can be used" | "Not started" | "Ended" | "Archived"

export const DISCOUNT_STATE_TONES: Record<DiscountState, StatusTone> = {
  "Can be used": "good",
  "Not started": "coming",
  Ended: "off",
  Archived: "off",
}

/** Whether a code works today, and if not, why. */
export function discountState(
  d: Pick<DiscountDto, "status" | "validFrom" | "validUntil">,
  today = todayInTunis()
): DiscountState {
  if (d.status === "archived") return "Archived"
  if (d.validUntil && d.validUntil < today) return "Ended"
  return d.validFrom && d.validFrom > today ? "Not started" : "Can be used"
}

/**
 * Why a discount resolved by code cannot be picked at a booking, or null
 * once it turns out fine after all (the eligible list a caller already
 * fetched just hadn't caught up yet). Checked in this order because a
 * later reason can be true of a discount for which an earlier one is the
 * actual, more useful explanation — an archived resource-rate discount
 * outside its own window is still first and foremost archived.
 */
export function discountIneligibilityReason(
  d: Pick<DiscountDto, "status" | "kind" | "appliesToAll" | "resourceRateIds" | "validFrom" | "validUntil">,
  resourceRateIds: ReadonlySet<string>
): string | null {
  if (d.status === "archived") return "archived"
  if (d.kind !== "resource_rate") return "not a rate discount"
  if (!isInWindow(d)) return "expired or not yet valid"
  if (!d.appliesToAll && !d.resourceRateIds.some((id) => resourceRateIds.has(id))) {
    return "doesn't cover this room's rates"
  }
  return null
}
