import { cycleWords } from "@/components/record/account"
import { formatTtc } from "@/lib/format"
import type { MembershipDto, PlannedPlanChangeDto } from "@/lib/service/HsService"

/** A cancelled one is leaving, not up for review. */
export const endingSoon = (memberships: MembershipDto[]) =>
  memberships.map((membership) => ({ membership, leaving: Boolean(membership.cancelledAt) }))

/** "quiet for 5 days", in full days since the last change. */
export function quietFor(updatedAt: string, nowMs: number): string {
  const days = Math.floor((nowMs - Date.parse(updatedAt)) / 86_400_000)
  return `quiet for ${days} ${days === 1 ? "day" : "days"}`
}

/** "then Full time, 300 TND TTC a month" for a renewal that moves to another plan, only the price when the plan stays. */
export function thenPlan(planned: PlannedPlanChangeDto | null | undefined): string {
  if (!planned) return ""
  const plan = planned.priceOnly ? "" : `${planned.planName}, `
  return `then ${plan}${formatTtc(planned.cycleNetTtc)} ${cycleWords(planned.cycleMonths)}`
}

/** "10 January" for a plain calendar date, read as that date in every zone. */
export function dayMonth(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long" }).format(
    new Date(`${date.slice(0, 10)}T00:00:00Z`),
  )
}

/** "12 days late", from the due date to the location's own today. */
export function daysLate(dueAt: string, today: string): string {
  const days = Math.round((Date.parse(today) - Date.parse(dueAt.slice(0, 10))) / 86_400_000)
  return `${days} ${days === 1 ? "day" : "days"} late`
}
