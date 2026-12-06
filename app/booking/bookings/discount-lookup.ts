import type { DiscountDto } from "@/lib/service/HsService"

/**
 * The discount holding `code`. An archived discount's code can be reused,
 * so the live holder wins over an archived one with the same code.
 */
export function liveFirstByCode(discounts: DiscountDto[], code: string): DiscountDto | undefined {
  const matches = discounts.filter((discount) => discount.code === code)
  return matches.find((discount) => discount.status === "active") ?? matches[0]
}
