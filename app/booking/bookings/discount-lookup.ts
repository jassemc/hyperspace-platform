import { formatDiscountValue, isInWindow } from "@/app/billing/discounts/discount-meta"
import type { FoundCode } from "@/components/form/chosen-discounts"
import { codeProblem } from "@/components/form/voucher-field"
import type { BookingDiscountDto, BookingDto, DiscountCodeDto, DiscountDto, FreeTimeUnit, ResourceDto, VoucherDto } from "@/lib/service/HsService"

/** What staff give a booking: one discount or one voucher, as the API takes no more. */
export type BookingChoice =
  | { discountId: string; code: string }
  /** `voucher` is missing for the one a booking has already, which is known by its code only. */
  | { voucherCode: string; title: string; detail: string; voucher?: VoucherDto }

type Room = Pick<ResourceDto, "rates" | "resourceType">

/** One unit of a booking, in words. */
const UNITS = { hourly: "hour", daily: "day" } as const

interface Terms {
  name: string
  /** It counts for every room price, or for these. */
  all: boolean
  rateIds: string[]
  freeUnit?: FreeTimeUnit | null
}

const ofDiscount = ({ code, appliesToAll, resourceRateIds, freeUnit }: DiscountDto): Terms => ({ name: code, all: appliesToAll, rateIds: resourceRateIds, freeUnit })
const ofVoucher = ({ code, scope, freeUnit }: VoucherDto): Terms => ({ name: `Voucher ${code}`, all: scope.all, rateIds: scope.ids, freeUnit })

/** Why it cannot be used for this room, or null. The API refuses the same. */
function unfitForRoom({ name, all, rateIds, freeUnit }: Terms, { rates, resourceType }: Room): string | null {
  if (!all && !rates?.some(({ id }) => rateIds.includes(id))) return `${name} is not for this room.`
  const mode = resourceType?.bookingMode
  const unit = mode && mode !== "none" ? UNITS[mode] : null
  return freeUnit && unit && freeUnit !== unit ? `${name} gives free ${freeUnit}s, and this room is booked by the ${unit}.` : null
}

/** The discounts that can be given now for this room. */
export const roomDiscounts = (discounts: DiscountDto[], room: Room): DiscountDto[] =>
  discounts.filter((discount) => isInWindow(discount) && !unfitForRoom(ofDiscount(discount), room))

const takesOff = (terms: Pick<DiscountDto, "percentOff" | "amountOffHt" | "freeCount" | "freeUnit">) =>
  `${formatDiscountValue(terms)}${terms.percentOff == null ? "" : " off"}`

const chosenVoucher = (voucher: VoucherDto): BookingChoice => ({
  voucherCode: voucher.code,
  title: takesOff(voucher),
  detail: `Voucher ${voucher.code}, ${voucher.discountCode}`,
  voucher,
})

/** What a typed code gives this room, or why it gives nothing. */
export function chosenFrom(found: FoundCode, room: Room, held?: string | null): { choice: BookingChoice } | { refused: string } {
  if ("voucher" in found) {
    const choice = chosenVoucher(found.voucher)
    const refused = choiceProblem(choice, room, held)
    return refused ? { refused } : { choice }
  }
  const { id, code } = found.discount
  const refused = unfitForRoom(ofDiscount(found.discount), room)
  return refused ? { refused } : { choice: { discountId: id, code } }
}

/** Why a chosen voucher cannot be used for the room as it is now. `held` is the one the booking has, which stays good. */
export function choiceProblem(choice: BookingChoice | null, room: Room | undefined, held?: string | null): string | null {
  if (!room || !choice || !("voucherCode" in choice) || !choice.voucher || choice.voucherCode === held) return null
  return unfitForRoom(ofVoucher(choice.voucher), room)
}

/** What a booking has now. */
export function choiceOf({ discount, appliedDiscount, voucherCode }: Pick<BookingDto, "discount" | "appliedDiscount" | "voucherCode">): BookingChoice | null {
  if (voucherCode) return { voucherCode, title: appliedDiscount?.code ?? "Voucher", detail: `Voucher ${voucherCode}` }
  return discount ? { discountId: discount.discountId, code: discount.code } : null
}

function usableCode(answer: DiscountCodeDto, room: Room): { choice: BookingChoice } | { refused: string } {
  const refused = codeProblem(answer, "resource_rate")
  if (refused) return { refused }
  return chosenFrom(answer.voucher ? { voucher: answer.voucher } : { discount: answer.discount! }, room)
}

/** What the code is that the customer typed on the website, and why it cannot be used. */
export function typedNote(typed: string, answer: DiscountCodeDto, room: Room): string {
  const { voucher, discount } = answer
  const they = `They typed ${voucher?.code ?? discount?.code ?? typed}`
  const usable = usableCode(answer, room)
  if ("refused" in usable) return `${they}. ${usable.refused}`
  return voucher ? `${they}, a voucher: ${takesOff(voucher)}.` : `${they}: ${takesOff(discount!)}.`
}

/** What a request is confirmed with until staff change it: what they chose before, else the code the customer typed. */
export function startingChoice({ kept, answer, room }: { kept: BookingDiscountDto | null; answer: DiscountCodeDto | undefined; room: Room }): BookingChoice | null {
  if (kept) return { discountId: kept.discountId, code: kept.code }
  const usable = answer && usableCode(answer, room)
  return usable && "choice" in usable ? usable.choice : null
}
