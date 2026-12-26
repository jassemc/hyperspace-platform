import type { PlanDto } from "@/lib/service/HsService"

/** What bookings and check-ins spend, whether or not a plan gives it today. */
const SPENT_BY_THE_APP = ["meeting_room", "half_day"]

/**
 * The kinds of credit worth offering. A kind is matched letter by letter when
 * it is spent, so a mistyped one could never be used.
 */
export function creditTypes(plans: Pick<PlanDto, "benefits">[]): string[] {
  const given = plans.flatMap(({ benefits }) => benefits.filter(({ benefitKind }) => benefitKind === "credit").map(({ benefitType }) => benefitType))
  return [...new Set([...SPENT_BY_THE_APP, ...given])]
}
