import type { ChargeDto, MembershipDto } from "@/lib/service/HsService"

const EXPIRING_WITHIN_DAYS = 30

export interface CustomerCharges {
  kind: "member" | "company"
  id: string
  name: string
  /** Charges to bill. Discount lines lower the total but are not counted. */
  count: number
  totalHt: number
  /** When the oldest of them was made. */
  since: string
}

/** What can be invoiced, one row per customer, the longest waiting first. */
export function chargesByCustomer(charges: ChargeDto[]): CustomerCharges[] {
  const groups = new Map<string, CustomerCharges>()
  for (const charge of charges) {
    const kind = charge.companyId ? "company" : "member"
    const id = charge.companyId ?? charge.memberId
    if (!id) continue
    const name =
      (kind === "company" ? charge.company?.name : charge.member?.fullName) || "Unnamed customer"
    const group = groups.get(id) ?? { kind, id, name, count: 0, totalHt: 0, since: charge.createdAt }
    if (charge.kind !== "discount") group.count += 1
    group.totalHt = Math.round((group.totalHt + charge.amountHt) * 1000) / 1000
    if (charge.createdAt < group.since) group.since = charge.createdAt
    groups.set(id, group)
  }
  return [...groups.values()].sort((a, b) => a.since.localeCompare(b.since))
}

/** Soonest end first; the API orders by creation. A cancelled one is leaving, not up for review. */
export function endingSoon(memberships: MembershipDto[]) {
  return memberships
    .toSorted((a, b) => (a.endsAt ?? "").localeCompare(b.endsAt ?? ""))
    .map((membership) => ({ membership, leaving: Boolean(membership.cancelledAt) }))
}

/** The renewal waiting longest first; the API orders by creation. */
export const toRenew = (memberships: MembershipDto[]) =>
  memberships.toSorted((a, b) => (a.nextRenewalAt ?? "").localeCompare(b.nextRenewalAt ?? ""))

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

/** The last day, in the location's own calendar, that counts as expiring soon. */
export function expiringBefore(timeZone: string, now: Date = new Date()): string {
  const date = new Date(new Intl.DateTimeFormat("en-CA", { timeZone }).format(now))
  date.setUTCDate(date.getUTCDate() + EXPIRING_WITHIN_DAYS)
  return date.toISOString().slice(0, 10)
}
