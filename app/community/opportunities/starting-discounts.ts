import { type ChosenDiscount, voucherUnfit } from "@/components/form/chosen-discounts"
import { codeProblem } from "@/components/form/voucher-field"
import type { DiscountCodeDto, DiscountDto, PlanDto } from "@/lib/service/HsService"

const byCode = (offered: DiscountDto[], code: string | null) => {
  const wanted = code?.trim().toUpperCase()
  return wanted ? offered.find((discount) => discount.code.toUpperCase() === wanted) : undefined
}

export const hasCode = (offered: DiscountDto[], code: string | null): boolean => byCode(offered, code) !== undefined

interface Typed {
  theirCode: string | null
  /** What the API says about it; left out until it is there. */
  answer: DiscountCodeDto | undefined
  plan: Pick<PlanDto, "id" | "kind"> | undefined
}

/** Why what they typed cannot be used with this plan, or null. */
function typedProblem(answer: DiscountCodeDto, plan: Typed["plan"]): string | null {
  const problem = codeProblem(answer, "plan")
  if (problem || !plan) return problem
  return answer.voucher ? voucherUnfit(answer.voucher, plan) : "It is not for this plan."
}

/** What a lead is given before staff choose: a code they typed counts before the offer the website showed everyone. */
export function startingDiscounts(offered: DiscountDto[], { theirCode, offerCode, answer, plan }: Typed & { offerCode: string | null }): ChosenDiscount[] {
  const theirs = byCode(offered, theirCode)
  if (!theirs && answer?.voucher && !typedProblem(answer, plan)) return [{ voucher: answer.voucher, lastDay: "" }]
  const discount = theirs ?? byCode(offered, offerCode)
  return discount ? [{ discountId: discount.id, lastDay: "" }] : []
}

/** Said when the code they typed gives them nothing. */
export function unusableCode(offered: DiscountDto[], { theirCode, answer, plan }: Typed): string | null {
  if (!theirCode || !answer || hasCode(offered, theirCode)) return null
  const problem = typedProblem(answer, plan)
  return problem && `They typed ${theirCode}. ${problem}`
}
