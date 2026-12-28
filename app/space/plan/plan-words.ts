import type { PlanDto } from "@/lib/service/HsService"

export function everyMonths(months: number): string {
  if (months === 1) return "Every month"
  return months === 12 ? "Every year" : `Every ${months} months`
}

export const paid = ({ kind, cycleMonths }: Pick<PlanDto, "kind" | "cycleMonths">) =>
  kind === "recurring" ? everyMonths(cycleMonths ?? 1) : "One time"
