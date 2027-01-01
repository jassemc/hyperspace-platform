import type { PlanDto, SeatsDto } from "@/lib/service/HsService"

/** "The open space is full: 11 people for 9 seats." */
export const fullNow = ({ capacity, present }: SeatsDto): string | null =>
  capacity > 0 && present >= capacity ? `The open space is full: ${present} people for ${capacity} seats.` : null

/** How a plan uses the open space: a seat every day, which the API works out, a seat per visit, or none. */
export function openSpaceUse({ id, benefits }: Pick<PlanDto, "id" | "benefits">, { dailyPlanIds }: Pick<SeatsDto, "dailyPlanIds">): "daily" | "visit" | null {
  if (dailyPlanIds.includes(id)) return "daily"
  return benefits.some(({ benefitType }) => benefitType === "half_day") ? "visit" : null
}

/** What to say before one more plan for the open space is sold, or null. Who is in now only matters for a start today. */
export function fullForPlan(plan: Pick<PlanDto, "id" | "benefits">, seats: SeatsDto, startsToday: boolean): string | null {
  const use = openSpaceUse(plan, seats)
  if (!use || seats.capacity === 0) return null
  if (use === "daily" && seats.held >= seats.capacity) {
    return `All ${seats.capacity} seats of the open space are already sold on the first day.`
  }
  return startsToday ? fullNow(seats) : null
}
