import type { PlanDto, SeatsDto } from "@/lib/service/HsService"

/** "The open space is full: 11 people for 9 seats." */
export const fullNow = ({ capacity, present }: SeatsDto): string | null =>
  capacity > 0 && present >= capacity ? `The open space is full: ${present} people for ${capacity} seats.` : null

const DAILY = new Set(["access_business_hours", "access_24_7"])

/** How a plan uses the open space: a seat every day, a seat per visit, or none because it comes with a desk or an office. */
export function openSpaceUse({ benefits, category }: Pick<PlanDto, "benefits" | "category">): "daily" | "visit" | null {
  const types = benefits.map(({ benefitType }) => benefitType)
  if (category?.slug === "private_office" || types.includes("dedicated_desk")) return null
  if (types.some((type) => DAILY.has(type))) return "daily"
  return types.includes("half_day") ? "visit" : null
}

/** What to say before one more plan for the open space is sold, or null. Who is in now only matters for a start today. */
export function fullForPlan(plan: Pick<PlanDto, "benefits" | "category">, seats: SeatsDto, startsToday: boolean): string | null {
  const use = openSpaceUse(plan)
  if (!use || seats.capacity === 0) return null
  if (use === "daily" && seats.held >= seats.capacity) {
    return `All ${seats.capacity} seats of the open space are already sold on the first day.`
  }
  return startsToday ? fullNow(seats) : null
}
