import type { StatusTone } from "@/components/status-tag"
import { lastsFor } from "@/components/record/account"
import { formatHtAsTtc } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"

export function everyMonths(months: number): string {
  if (months === 1) return "Every month"
  return months === 12 ? "Every year" : `Every ${months} months`
}

/** How a plan is paid: "Every month", or "One time, for 2 months". */
export function paid({ kind, cycleMonths, ...period }: Pick<PlanDto, "kind" | "cycleMonths" | "periodType" | "periodValue">): string {
  if (kind === "recurring") return everyMonths(cycleMonths ?? 1)
  const lasts = lastsFor(period)
  return lasts ? `One time, ${lasts}` : "One time"
}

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
  return `${onIt} Nobody new can get it, no room offers it any more, and its code is free for another plan. You can sell it again later, but then you choose its rooms again. To only take it off the website, edit it and hide it instead.`
}

/** What happens when an archived plan is sold again, before staff agree to it. */
export function sellAgainWords({ priceHt, vatRate, hidden }: Pick<PlanDto, "priceHt" | "vatRate" | "hidden">): string {
  const price = `New people can get it at ${formatHtAsTtc(priceHt, vatRate)}`
  const seen = hidden ? `${price}. It stays hidden from the website.` : `${price}, and it is on the website again.`
  return `${seen} Who has it already keeps their own price. No room offers it until you choose it there again.`
}

/** The API leaves the code out when another plan took it. */
export function soldAgainWords({ name, code }: Pick<PlanDto, "name" | "code">, codeNow?: string | null): string {
  const lost = code && !codeNow ? `, without its code ${planCode(code)}: another plan has it now` : ""
  return `${name} is on sale again${lost}`
}
