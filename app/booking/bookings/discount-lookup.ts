import type { BookingDiscountDto, DiscountDto } from "@/lib/service/HsService"

/**
 * The discount holding `code`. An archived discount's code can be reused,
 * so the live holder wins over an archived one with the same code.
 */
export function liveFirstByCode(discounts: DiscountDto[], code: string): DiscountDto | undefined {
  const matches = discounts.filter((discount) => discount.code === code)
  return matches.find((discount) => discount.status === "active") ?? matches[0]
}

/** The code of the chosen discount: an offered one, or the one the booking keeps after it left the offer. */
export function codeOfChoice(
  id: string,
  offered: Pick<DiscountDto, "id" | "code">[],
  kept: Pick<BookingDiscountDto, "discountId" | "code"> | null
): string | undefined {
  return offered.find((discount) => discount.id === id)?.code ?? (kept?.discountId === id ? kept.code : undefined)
}
