import { membershipSnapshot } from "@/app/community/memberships/membership-snapshot"
import type { InvoiceDto, MembershipCreditBalancesDto, MembershipDto, PlanDto, PlanPeriodType } from "@/lib/service/HsService"
import { dayKey, formatEnumLabel, formatTimeOfDay } from "@/lib/format"

/** More credits than this are a bar instead of a hexagon each. */
export const MAX_HEXAGONS = 9

/** "Ines Mabrouk" as its heavy and its light part. */
export function splitName(name: string): [string, string] {
  const [first = "", ...rest] = name.trim().split(/\s+/)
  return [first, rest.join(" ")]
}

export interface CreditsLeft {
  type: string
  left: number
  /**
   * What the plans give, to read `left` against. Null unless it is
   * true. The API's `granted` cannot serve: it counts every credit ever
   * given, so it doubles with the first renewal.
   */
  of: number | null
  nextExpiry: string | null
}

/** Credits by kind across memberships, the kinds that can still be used first. */
export function creditsLeft(blocks: MembershipCreditBalancesDto[], memberships: MembershipDto[]): CreditsLeft[] {
  const known = new Map(memberships.map((membership) => [membership.id, membership]))
  const kinds = new Map<string, { left: number; given: number; allowance: number | null; nextExpiry: string | null }>()
  for (const { membershipId, balances } of blocks) {
    const membership = known.get(membershipId)
    for (const { creditType, available, granted, nextExpiry } of balances) {
      const kind = kinds.get(creditType) ?? { left: 0, given: 0, allowance: 0, nextExpiry: null }
      kind.left += available
      kind.given += granted
      if (granted > 0 && membership?.status !== "ended") {
        const allowance = membership ? planCredits(membership, creditType) : null
        kind.allowance = kind.allowance === null || allowance === null ? null : kind.allowance + allowance
      }
      if (nextExpiry && (!kind.nextExpiry || nextExpiry < kind.nextExpiry)) kind.nextExpiry = nextExpiry
      kinds.set(creditType, kind)
    }
  }
  return [...kinds]
    .filter(([, kind]) => kind.given > 0 || kind.left > 0)
    .map(([type, { left, allowance, nextExpiry }]) => ({
      type,
      left,
      of: allowance && allowance >= left ? allowance : null,
      nextExpiry,
    }))
    .sort((a, b) => Number(b.left > 0) - Number(a.left > 0))
}

/** How many credits of a kind the plan gives at a time, by the terms it was sold on. */
function planCredits(membership: MembershipDto, creditType: string): number {
  return membershipSnapshot(membership)
    .benefits.filter((benefit) => benefit.benefitKind === "credit" && benefit.benefitType === creditType)
    .reduce((sum, benefit) => sum + Number(benefit.amount ?? 0), 0)
}

/** The clock time and the day of an instant, for a large and a light reading. */
export function whenParts(at: string, today: string, timeZone: string): { time: string; day: string } {
  const key = dayKey(at, timeZone)
  const tomorrow = new Date(`${today}T00:00:00Z`)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const day =
    key === today
      ? "today"
      : key === tomorrow.toISOString().slice(0, 10)
        ? "tomorrow"
        : new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" })
            .format(new Date(at))
            .replace(",", "")
  return { time: formatTimeOfDay(at, timeZone), day }
}

export interface PlanNow {
  membership: MembershipDto
  /** How many other active ones there are. */
  more: number
}

/** The plan to show out of all a customer holds: an active one, else a paused, else a coming one. */
export function planNow(memberships: MembershipDto[]): PlanNow | null {
  for (const status of ["active", "paused", "pending"] as const) {
    const [membership, ...others] = memberships.filter((item) => item.status === status)
    if (membership) return { membership, more: status === "active" ? others.length : 0 }
  }
  return null
}

/** "Today", else "22 Dec", with the year when it is not this one. */
export function shortDay(at: string, today: string, timeZone: string): string {
  const key = dayKey(at, timeZone)
  if (key === today) return "Today"
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "numeric",
    month: "short",
    year: key.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  }).format(new Date(at))
}

/** The last day of a stretch whose end the API gives as the first day after it. */
export function lastDay(endsAt: string): string {
  const day = new Date(`${endsAt.slice(0, 10)}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() - 1)
  return day.toISOString().slice(0, 10)
}

/** "31 August", with the year when it is not this one. A plain calendar date, the same in every zone. */
export function longDate(date: string, today: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  }).format(new Date(`${date.slice(0, 10)}T00:00:00Z`))
}

/** Cancelled before its first day: it never runs, whatever its end date after the notice. Mirrors the API's rule. */
export const calledOff = ({ startsAt, cancelledAt }: Pick<MembershipDto, "startsAt" | "cancelledAt">): boolean =>
  Boolean(cancelledAt && cancelledAt < startsAt)

/** Where a membership stands in its term, in a few words. */
export function termLine(
  { status, startsAt, endsAt, cancelledAt }: Pick<MembershipDto, "status" | "startsAt" | "endsAt" | "cancelledAt">,
  today: string,
): string {
  if (calledOff({ startsAt, cancelledAt })) return "Cancelled before it started"
  if (status === "ended") return endsAt ? `Ended ${longDate(endsAt, today)}` : "Ended"
  if (cancelledAt) return endsAt ? `Leaving, ends ${longDate(endsAt, today)}` : "Leaving"
  const ends = endsAt ? `, ends ${longDate(endsAt, today)}` : ""
  if (status === "pending") return `Starts ${longDate(startsAt, today)}${ends}`
  if (status === "paused") return `Paused${ends}`
  return endsAt ? `Ends ${longDate(endsAt, today)}` : "No end date"
}

/** When an invoice is due. Late from the day after, and only once the customer has it. */
export function dueWords(
  { status, dueAt }: Pick<InvoiceDto, "status" | "dueAt">,
  today: string,
): { late: boolean; words: string } {
  const late = status === "sent" && dueAt.slice(0, 10) < today
  return { late, words: `${late ? "Overdue since" : "Due"} ${longDate(dueAt, today)}` }
}

/** An API word such as "meeting_room_hour" as people read it: "Meeting room hour". */
export function sentence(value: string): string {
  const words = formatEnumLabel(value)
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Why credits moved, without the id of the booking behind it. */
export function creditReason(reason: string | null | undefined): string {
  return (reason ?? "").replace(/\s*\b[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, "").trim()
}

/** How often a plan bills, to follow a price: "240 TND a month". */
export function cycleWords(months: number | null | undefined): string {
  if (!months) return "once"
  return months === 1 ? "a month" : `every ${months} months`
}

type Period = Pick<PlanDto, "cycleMonths" | "periodType" | "periodValue">

const A_PERIOD: Record<PlanPeriodType, string> = { half_day: "half a day", day: "a day", week: "a week", month: "a month" }

/** How long a plan sold once lasts: "for 2 months". Null when it has no fixed length. */
export function lastsFor({ periodType, periodValue }: Omit<Period, "cycleMonths">): string | null {
  if (!periodType || !periodValue) return null
  return `for ${periodValue === 1 ? A_PERIOD[periodType] : `${periodValue} ${formatEnumLabel(periodType)}s`}`
}

/** What a price pays for, to follow it: "190 TND a month", "160 TND for 2 months". */
export function periodWords(plan: Period): string {
  return plan.cycleMonths ? cycleWords(plan.cycleMonths) : (lastsFor(plan) ?? cycleWords(null))
}

/** The same for a membership, on the terms it was sold on. */
export const membershipPeriodWords = (membership: MembershipDto): string =>
  periodWords({ ...membership, cycleMonths: membershipSnapshot(membership).plan?.cycleMonths })
