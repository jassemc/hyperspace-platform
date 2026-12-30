import type { PlanDto } from "@/lib/service/HsService"

/** Good on the day it is sold only. A pack to use over weeks, such as Occasional, counts as a membership. */
export const isDayPass = ({ kind, benefits }: Pick<PlanDto, "kind" | "benefits">) =>
  kind === "one_off" && benefits.some(({ benefitType, expiresAfterDays }) => benefitType === "half_day" && expiresAfterDays === 1)

/** The day passes on sale, the cheapest first. */
export const passesOf = (plans: PlanDto[]) => plans.filter(isDayPass).toSorted((a, b) => a.priceHt - b.priceHt)

/** The charges a sale makes, as the API will write them, to say what to pay before it is saved. */
export function passCharges({ priceHt, setupFee, deposit, vatRate }: Pick<PlanDto, "priceHt" | "setupFee" | "deposit" | "vatRate">) {
  return [priceHt, setupFee, deposit]
    .filter((amountHt) => amountHt > 0)
    .map((amountHt) => ({ amountHt, vat: Math.round(amountHt * vatRate * 10) / 1000 }))
}

export type SaleStep = "invoice" | "payment" | "check-in"

/** What a sale did not finish, and why. */
export interface Unfinished {
  step: SaleStep
  reason: string
}

const STEPS: Record<SaleStep, string> = {
  invoice: "The invoice was not created, so no payment is recorded.",
  payment: "The payment was not recorded.",
  "check-in": "They are not checked in.",
}

export const unfinishedText = ({ step, reason }: Unfinished) => `${STEPS[step]} ${reason}`
