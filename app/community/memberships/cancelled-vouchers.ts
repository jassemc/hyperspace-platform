import { opensAgain, vouchersNamed } from "@/app/billing/discounts/voucher-meta"
import type { MembershipDiscountDto, MembershipDto } from "@/lib/service/HsService"
import { membershipSnapshot } from "./membership-snapshot"
import { plannedVouchers } from "./plan-change"

const codesOf = (discounts: MembershipDiscountDto[]) => discounts.flatMap(({ voucherCode }) => voucherCode ?? [])

/** Before the first day a bill does not matter, only a document that was issued. */
function beforeFirstDay(membership: MembershipDto): string | null {
  const { discounts, runningBillDiscounts } = membership
  // A list leaves out those the first bill used up. A plan sold once shows all that its bill used.
  const unknown = !runningBillDiscounts && membershipSnapshot(membership).plan?.kind !== "one_off"
  const codes = codesOf([...discounts, ...(runningBillDiscounts ?? [])])
  if (!unknown && codes.length === 0) return null
  const named = unknown ? "Any voucher used for it" : vouchersNamed(codes)
  const [them, their] = !unknown && codes.length > 1 ? ["them", "their"] : ["it", "its"]
  return `${named} can then be used again, unless an invoice or receipt was already made for ${them}, or ${their} last day is over.`
}

/** What becomes of the vouchers of a membership that is cancelled today, or null. The API decides it the same way. */
export function cancelledVouchers(membership: MembershipDto, today: string): string | null {
  const planned = plannedVouchers(membership)
  const sentences = [
    today < membership.startsAt ? beforeFirstDay(membership) : opensAgain(codesOf(membership.discounts)),
    planned.length > 0 && `${vouchersNamed(planned)} can then be used again, unless ${planned.length > 1 ? "their" : "its"} last day is over.`,
  ]
  return sentences.filter(Boolean).join(" ") || null
}
