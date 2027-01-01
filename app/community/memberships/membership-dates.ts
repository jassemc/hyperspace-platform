import { calledOff, longDate as dayAndMonth } from "@/components/record/account"
import { formatDate } from "@/lib/format"
import type { MembershipDto } from "@/lib/service/HsService"

/** "26 Dec 2026", as the date fields write it. */
const longDate = (day: string) =>
  new Date(`${day.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

/** "26 Dec 2026 until cancelled". The API ends a plan bought once with its last credit. */
export const runs = (startsAt: string, endsAt: string, once = false) =>
  startsAt && `${longDate(startsAt)} ${endsAt ? `to ${longDate(endsAt)}` : once ? "until its credits expire" : "until cancelled"}`

/** What an empty last day means, for the field itself. */
export const openEnd = (once: boolean) =>
  once
    ? { placeholder: "When its credits expire", hint: "Leave it empty to end it when its last credit expires." }
    : { placeholder: "Until cancelled", hint: "Leave it empty to run until it is cancelled." }

/** "Renewal due since 1 December" for one whose next cycle has started and is not billed, else null. */
export function dueRenewal({ status, nextRenewalAt }: MembershipDto, today: string): string | null {
  if (status !== "active" || !nextRenewalAt || nextRenewalAt > today) return null
  return nextRenewalAt === today ? "Renewal due today" : `Renewal due since ${dayAndMonth(nextRenewalAt, today)}`
}

/** Whether the next period needs a click. One from before today was left to staff, so it needs one even when ticked. */
export function renewalWords(
  { autoRenew, nextRenewalAt, status }: Pick<MembershipDto, "autoRenew" | "nextRenewalAt" | "status">,
  today: string,
): string | null {
  if (!nextRenewalAt) return null
  if (!autoRenew) return "Renewed by hand"
  return status === "active" && nextRenewalAt < today
    ? "Renew it by hand this time, then it renews automatically"
    : "Renews automatically"
}

/** What Renew adds, and a warning when that cycle has not started. The day it ends is the API's to work out. */
export function renewWords({ nextRenewalAt }: Pick<MembershipDto, "nextRenewalAt">, today: string): { adds: string; ahead: string | null } {
  if (!nextRenewalAt) return { adds: "It adds one more billing cycle, and its charge.", ahead: null }
  return {
    adds: `It adds the cycle that starts on ${dayAndMonth(nextRenewalAt, today)}, and its charge.`,
    ahead: nextRenewalAt > today ? "This cycle has not started yet. Renew now only to bill it ahead." : null,
  }
}

/** How its term ends, under its first day in a list. */
export function termEnd(membership: Pick<MembershipDto, "startsAt" | "endsAt" | "cancelledAt">): string {
  if (calledOff(membership)) return "never started"
  return membership.endsAt ? `until ${formatDate(membership.endsAt)}` : "open-ended"
}

/** The first of them that has not ended by `day`. */
export const stillRuns = (memberships: MembershipDto[], day: string) => memberships.find(({ endsAt }) => !endsAt || endsAt >= day)
