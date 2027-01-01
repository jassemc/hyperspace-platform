import type { ChosenDiscount } from "@/components/form/chosen-discounts"
import type { DiscountDto } from "@/lib/service/HsService"

const byCode = (offered: DiscountDto[], code: string | null) => {
  const wanted = code?.trim().toUpperCase()
  return wanted ? offered.find((discount) => discount.code.toUpperCase() === wanted) : undefined
}

/** What a lead is given before staff choose: a code they typed counts before the offer the website showed everyone. */
export function startingDiscounts(
  offered: DiscountDto[],
  { theirCode, offerCode }: { theirCode: string | null; offerCode: string | null }
): ChosenDiscount[] {
  const discount = byCode(offered, theirCode) ?? byCode(offered, offerCode)
  return discount ? [{ discountId: discount.id, lastDay: "" }] : []
}

/** Said when the code they typed gives them nothing. */
export const unusableCode = (offered: DiscountDto[], theirCode: string | null): string | null =>
  theirCode && !byCode(offered, theirCode) ? `They typed ${theirCode}, which is not a discount that can be used.` : null
