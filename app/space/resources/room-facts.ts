import type { Board, BoardBlock } from "@/app/today/board"
import { formatPriceHt, formatTimeOfDay } from "@/lib/format"
import type { RateIntervalType, ResourceRateDto } from "@/lib/service/HsService"

/** What the front desk asks first: is it free, and until when. Null outside the hours of the day. */
export function roomNow(
  day: Pick<Board, "startMs" | "endMs" | "closed" | "timeZone"> & { blocks: Pick<BoardBlock, "startMs" | "endMs">[] },
  now: number,
): string | null {
  if (day.closed || now < day.startMs || now >= day.endMs) return null
  const time = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), day.timeZone)
  const blocks = day.blocks.toSorted((a, b) => a.startMs - b.startMs)
  let until = now
  for (const { startMs, endMs } of blocks) if (startMs <= until && endMs > until) until = endMs
  if (until > now) return `In use until ${time(until)}`
  const next = blocks.find(({ startMs }) => startMs > now)
  return next ? `Free until ${time(next.startMs)}` : "Free for the rest of the day"
}

function duration(minutes: number): string {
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

const PER: Record<RateIntervalType, string> = {
  once: "once",
  hour: "per hour",
  half_day: "per half day",
  day: "per day",
  week: "per week",
  month: "per month",
}

export function rateLine({ priceHt, intervalType, isWeekendRate }: ResourceRateDto): string {
  return `${formatPriceHt(priceHt)} ${PER[intervalType]}${isWeekendRate ? ", weekends" : ""}`
}
