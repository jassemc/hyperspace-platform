import type { StatusTone } from "@/components/status-tag"
import type { PlanDto } from "@/lib/service/HsService"

export function everyMonths(months: number): string {
  if (months === 1) return "Every month"
  return months === 12 ? "Every year" : `Every ${months} months`
}

export const paid = ({ kind, cycleMonths }: Pick<PlanDto, "kind" | "cycleMonths">) =>
  kind === "recurring" ? everyMonths(cycleMonths ?? 1) : "One time"

export const membershipCount = (count: number) => `${count} ${count === 1 ? "membership" : "memberships"}`

export const PLAN_STATUS: Record<PlanDto["status"], { label: string; tone: StatusTone }> = {
  active: { label: "On sale", tone: "good" },
  archived: { label: "No longer sold", tone: "off" },
}
