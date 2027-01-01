import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { addMonths } from "@/components/booking/calendar/types"
import type { PickerOption } from "@/components/form/search-picker"
import type { StatusTone } from "@/components/status-tag"
import { businessToday, dayKey, formatCalendarDate } from "@/lib/format"
import type { DiscountDto, VoucherDto, VoucherState } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { discountState, formatDiscountValue } from "./discount-meta"

export const VOUCHER_STATE_TABS: { value: VoucherState; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "used", label: "Used" },
  { value: "expired", label: "Over" },
  { value: "cancelled", label: "Cancelled" },
]

/** How a voucher stands, and since when. */
export function voucherState({ state, usedAt, validUntil }: Pick<VoucherDto, "state" | "usedAt" | "validUntil">): { label: string; tone: StatusTone } {
  switch (state) {
    case "open":
      return { label: "Open", tone: "good" }
    case "used":
      return { label: usedAt ? `Used on ${formatCalendarDate(dayKey(usedAt, DEFAULT_TIMEZONE))}` : "Used", tone: "plain" }
    case "expired":
      return { label: `Over since ${formatCalendarDate(validUntil)}`, tone: "off" }
    case "cancelled":
      return { label: "Cancelled", tone: "off" }
  }
}

export const givenTo = ({ member, holderName }: Pick<VoucherDto, "member" | "holderName">): string =>
  member?.name || holderName || "Nobody in particular"

/** What the API fills in when no last day is sent. */
export const startingLastDay = (discount: Pick<DiscountDto, "validUntil"> | undefined, today = businessToday()): string =>
  discount?.validUntil ?? addMonths(today, 3)

/** Where a used voucher went. */
export function voucherUse({ membershipId, bookingId }: Pick<VoucherDto, "membershipId" | "bookingId">): { href: string; label: string } | null {
  if (membershipId) return { href: membershipPath(membershipId), label: "See the membership" }
  return bookingId ? { href: `/booking/bookings?booking=${bookingId}`, label: "See the booking" } : null
}

/** "1 free week, for a membership", for a discount or a voucher of it. */
export const voucherGives = (terms: Pick<DiscountDto, "kind" | "percentOff" | "amountOffHt" | "freeCount" | "freeUnit">): string =>
  `${formatDiscountValue(terms)}, for a ${terms.kind === "plan" ? "membership" : "room"}`

/** The discounts that new vouchers can be made from today. */
export const voucherOptions = (discounts: DiscountDto[], today = businessToday()): PickerOption[] =>
  discounts
    .filter((discount) => discountState(discount, today) === "Can be used")
    .map((discount) => ({ id: discount.id, title: discount.code, detail: `${discount.name}, ${voucherGives(discount)}` }))

/** "Voucher A", "Vouchers A and B". */
export const vouchersNamed = (codes: string[]): string =>
  codes.length === 1 ? `Voucher ${codes[0]}` : `Vouchers ${codes.slice(0, -1).join(", ")} and ${codes.at(-1)}`

/** When the vouchers of a membership that has begun open again: it is cancelled, or their discount is removed. */
export function opensAgain(codes: string[]): string | null {
  if (codes.length === 0) return null
  return `${vouchersNamed(codes)} can then be used again, ${codes.length > 1 ? "each " : ""}if no bill used it yet and its last day is not over.`
}
