import type { PriceTile } from "@/components/cards/parts"
import type { Board, BoardBlock } from "@/app/today/board"
import { RATE_INTERVAL_LABELS as INTERVAL_LABELS } from "@/app/billing/resource-rates/rate-meta"
import { formatHt, formatHtAsTtc, formatTimeOfDay } from "@/lib/format"
import type { RateIntervalType, ResourceRateDto } from "@/lib/service/HsService"

/** What the front desk asks first: is it free, and until when. Null outside the hours of the day. */
export function roomNow(
  day: Pick<Board, "startMs" | "endMs" | "closed" | "timeZone"> & {
    blocks: Pick<BoardBlock, "startMs" | "endMs">[]
    /** When it is out of use. */
    closures?: Pick<BoardBlock, "startMs" | "endMs">[]
  },
  now: number,
): string | null {
  if (day.closed || now < day.startMs || now >= day.endMs) return null
  const time = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), day.timeZone)
  const { closures = [] } = day
  const closure = closures.find(({ startMs, endMs }) => startMs <= now && endMs > now)
  if (closure) return closure.endMs < day.endMs ? `Blocked until ${time(closure.endMs)}` : "Blocked for the rest of the day"
  const blocks = day.blocks.toSorted((a, b) => a.startMs - b.startMs)
  let until = now
  for (const { startMs, endMs } of blocks) if (startMs <= until && endMs > until) until = endMs
  if (until > now) return `In use until ${time(until)}`
  const next = [...blocks, ...closures].toSorted((a, b) => a.startMs - b.startMs).find(({ startMs }) => startMs > now)
  return next ? `Free until ${time(next.startMs)}` : "Free for the rest of the day"
}

type Span = Pick<BoardBlock, "startMs" | "endMs">

/** What can still be booked today, from now on: the open hours less the bookings. */
export function freeTimes(open: Span[], blocks: Span[], now: number, minMinutes = 0): Span[] {
  const booked = blocks.toSorted((a, b) => a.startMs - b.startMs)
  return open
    .flatMap(({ startMs, endMs }) => {
      const free: Span[] = []
      let from = Math.max(startMs, now)
      for (const block of booked) {
        if (block.startMs > from) free.push({ startMs: from, endMs: Math.min(block.startMs, endMs) })
        from = Math.max(from, block.endMs)
      }
      return [...free, { startMs: from, endMs }]
    })
    .filter((span) => span.endMs > span.startMs && span.endMs - span.startMs >= minMinutes * 60_000)
}

export function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`].filter(Boolean).join(" ")
}

/** How long one booking may be, or null when nothing limits it. */
export function bookingLength(min?: number | null, max?: number | null): string | null {
  if (min && max) return min === max ? duration(min) : `${duration(min)} to ${duration(max)}`
  if (min) return `${duration(min)} or more`
  return max ? `Up to ${duration(max)}` : null
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`

/** Whole days from two days on: "1 hour", "24 hours", "3 days". */
export const hoursBefore = (hours: number) => (hours >= 48 && hours % 24 === 0 ? count(hours / 24, "day") : count(hours, "hour"))

export const daysAhead = (days: number) => count(days, "day")

const SHORTEST_FIRST: RateIntervalType[] = ["hour", "half_day", "day", "week", "month", "once"]

/** The prices of a room by length, a weekend price with the normal one it replaces. */
export function priceTiles(rates: ResourceRateDto[]): PriceTile[] {
  const text = ({ priceHt, vatRate }: ResourceRateDto) => formatHtAsTtc(priceHt, vatRate)
  return SHORTEST_FIRST.flatMap((id) => {
    const same = rates.filter(({ intervalType }) => intervalType === id)
    const normal = same.find(({ isWeekendRate }) => !isWeekendRate)
    const weekend = same.find(({ isWeekendRate }) => isWeekendRate)
    const label = INTERVAL_LABELS[id]
    if (normal) return [{ id, label, price: text(normal), ht: formatHt(normal.priceHt), note: weekend ? `${text(weekend)} on weekends` : null }]
    return weekend ? [{ id, label, price: text(weekend), ht: formatHt(weekend.priceHt), note: "Weekends only" }] : []
  })
}
