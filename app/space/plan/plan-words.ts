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

/** The API adds "__archived_" and an id, so that a new plan can take the code. */
export const planCode = (code?: string | null) => code?.split("__archived_")[0] ?? null

/** What happens when a plan is no longer sold, before staff agree to it. */
export function stopSellingWords(memberships: number): string {
  const onIt =
    memberships === 0
      ? "Nobody has it now."
      : memberships === 1
        ? "The membership on it goes on as before."
        : `The ${memberships} memberships on it go on as before.`
  return `${onIt} Nobody new can get it, no room offers it any more, and it cannot be brought back. To only take it off the website, edit it and hide it instead.`
}
