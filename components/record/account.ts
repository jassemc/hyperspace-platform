import type { InvoiceDto, MembershipCreditBalancesDto, MembershipDto } from "@/lib/service/HsService"
import { dayKey, formatEnumLabel, formatTimeOfDay } from "@/lib/format"

/** More hexagons than this say less than the number beside them. */
export const MAX_HEXAGONS = 12

/** "Ines Mabrouk" as its heavy and its light part. */
export function splitName(name: string): [string, string] {
  const [first = "", ...rest] = name.trim().split(/\s+/)
  return [first, rest.join(" ")]
}

export interface CreditsLeft {
  type: string
  left: number
  /**
   * What they are left of. Null unless it is true and readable: the API counts
   * every credit ever granted, so after a renewal it is no longer an allowance.
   */
  of: number | null
  nextExpiry: string | null
}

/** Credits by kind across memberships, the kinds that can still be used first. */
export function creditsLeft(blocks: MembershipCreditBalancesDto[]): CreditsLeft[] {
  const kinds = new Map<string, { left: number; granted: number; expired: number; nextExpiry: string | null }>()
  for (const { creditType, available, granted, expired, nextExpiry } of blocks.flatMap((block) => block.balances)) {
    const kind = kinds.get(creditType) ?? { left: 0, granted: 0, expired: 0, nextExpiry: null }
    kind.left += available
    kind.granted += granted
    kind.expired += expired
    if (nextExpiry && (!kind.nextExpiry || nextExpiry < kind.nextExpiry)) kind.nextExpiry = nextExpiry
    kinds.set(creditType, kind)
  }
  return [...kinds]
    .filter(([, kind]) => kind.granted > 0 || kind.left > 0)
    .map(([type, { left, granted, expired, nextExpiry }]) => ({
      type,
      left,
      of: expired === 0 && granted <= MAX_HEXAGONS && granted >= left ? granted : null,
      nextExpiry,
    }))
    .sort((a, b) => Number(b.left > 0) - Number(a.left > 0))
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

/** The plan a customer is on, and how many other active ones they hold. */
export function planNow(
  items: MembershipDto[],
  active: number,
): { membership: MembershipDto; more: number } | null {
  for (const status of ["active", "paused", "pending"] as const) {
    const membership = items.find((item) => item.status === status)
    if (membership) return { membership, more: status === "active" ? Math.max(0, active - 1) : 0 }
  }
  return null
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

/** Where a membership stands in its term, in a few words. */
export function termLine(
  { status, startsAt, endsAt, cancelledAt }: Pick<MembershipDto, "status" | "startsAt" | "endsAt" | "cancelledAt">,
  today: string,
): string {
  if (status === "ended") return endsAt ? `Ended ${longDate(endsAt, today)}` : "Ended"
  if (cancelledAt) return endsAt ? `Leaving, ends ${longDate(endsAt, today)}` : "Leaving"
  if (status === "pending") return `Starts ${longDate(startsAt, today)}`
  if (status === "paused") return "Paused"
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

/** How often a plan bills, to follow a price: "240 TND a month". */
export function cycleWords(months: number | null | undefined): string {
  if (!months) return "once"
  return months === 1 ? "a month" : `every ${months} months`
}
