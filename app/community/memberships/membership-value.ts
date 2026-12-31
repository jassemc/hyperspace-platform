import type { MembershipCycleDto, MembershipDiscountDto, MembershipDto } from "@/lib/service/HsService"
import { formatPriceHt } from "@/lib/format"
import { membershipSnapshot, type SnapshotExtra } from "./membership-snapshot"

/**
 * Pure: safe to import from client components. What a membership bills per
 * cycle, as the API charges it: plan and extras at list price, what the
 * discount takes off each as a negative number, and the total. Nothing is
 * added up here. Deposits and setup fees are one-off and stay out of it.
 */
export interface MembershipValue extends MembershipCycleDto {
  extras: SnapshotExtra[]
  discount: MembershipDiscountDto | null
}

export function membershipValue(membership: MembershipDto): MembershipValue {
  return { ...membership.cycle, extras: membershipSnapshot(membership).extras, discount: membership.discount ?? null }
}

/**
 * Says what the figure is made of, so a total nobody recognises can be traced
 * back to the list price, what the discount took off and the extras on top.
 * Null when the total is just the plan and there is nothing to explain.
 */
export function valueBreakdown({
  planListHt,
  discountHt,
  extras,
  extrasHt,
  discount,
}: MembershipValue): string | null {
  if (extras.length === 0 && !discount) return null

  const off =
    discount && discountHt !== 0 ? ` − ${formatPriceHt(-discountHt)} (${discount.code})` : ""
  const addOns =
    extras.length > 0
      ? ` + ${extras.length} extra${extras.length > 1 ? "s" : ""} (${formatPriceHt(extrasHt)})`
      : ""
  return `${formatPriceHt(planListHt)} plan${addOns}${off}`
}
