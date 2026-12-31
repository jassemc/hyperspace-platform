import type { PlanDto } from "@/lib/service/HsService"

/** Good on the day it is sold only. A pack to use over weeks, such as Occasional, counts as a membership. */
export const isDayPass = ({ kind, benefits }: Pick<PlanDto, "kind" | "benefits">) =>
  kind === "one_off" && benefits.some(({ benefitType, expiresAfterDays }) => benefitType === "half_day" && expiresAfterDays === 1)

/** The day passes on sale, the cheapest first. */
export const passesOf = (plans: PlanDto[]) => plans.filter(isDayPass).toSorted((a, b) => a.priceHt - b.priceHt)
