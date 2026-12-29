import type { Availability } from "@/lib/availability"
import { formatTimeOfDay } from "@/lib/format"
import { wallClockToUtcMs, type Slot } from "@/lib/slots"
import { cn } from "@/lib/utils"

/** The blues of the room's day strip, with the hatch of the booking page over what is taken. */
const HATCH = "bg-[repeating-linear-gradient(135deg,var(--hatch)_0,var(--hatch)_4px,transparent_4px,transparent_9px)]"
const PAINT = {
  free: "bg-tint",
  taken: cn(HATCH, "bg-chart-5/40 [--hatch:var(--color-primary)]"),
  waiting: cn(HATCH, "bg-waiting [--hatch:var(--color-amber-500)]"),
  blocked: cn(HATCH, "bg-muted [--hatch:var(--color-muted-foreground)]"),
  chosen: "bg-primary",
  /** Where the chosen time runs into a taken one. */
  clash: cn(HATCH, "bg-white [--hatch:var(--color-destructive)]"),
}

const HOUR_MS = 3_600_000

interface Block {
  start: number
  end: number
  paint: keyof typeof PAINT
}

/** A day of the room from opening to closing: what is free, what is taken, and the chosen time. */
export function DayTimeline({
  availability,
  date,
  selected,
  timeZone,
  nowMs,
}: Readonly<{
  availability: Availability
  date: string
  selected: Slot | null
  timeZone: string
  nowMs: number
}>) {
  const windows = (availability.days.find((day) => day.date === date)?.windows ?? []).map(({ open, close }) => ({
    start: wallClockToUtcMs(date, open, timeZone),
    end: wallClockToUtcMs(date, close, timeZone),
  }))
  const dayStart = Math.min(...windows.map(({ start }) => start))
  const dayEnd = Math.max(...windows.map(({ end }) => end))
  if (windows.length === 0 || dayEnd <= dayStart) return null

  const shown = ({ start, end }: { start: number; end: number }) => end > dayStart && start < dayEnd
  const booked = availability.bookings
    .map(({ startsAt, endsAt, status, blocked }): Block => ({
      start: Date.parse(startsAt),
      end: Date.parse(endsAt),
      paint: blocked ? "blocked" : status === "pending" ? "waiting" : "taken",
    }))
    .filter(shown)
  const chosen = [selected]
    .flatMap((slot): Block[] => (slot ? [{ start: Date.parse(slot.startUtc), end: Date.parse(slot.endUtc), paint: "chosen" }] : []))
    .filter(shown)
  const clashes = chosen.flatMap(({ start, end }) =>
    booked
      .map((block): Block => ({ start: Math.max(start, block.start), end: Math.min(end, block.end), paint: "clash" }))
      .filter((block) => block.end > block.start)
  )
  const free = windows
    .map(({ start, end }): Block => ({ start: Math.max(start, nowMs), end, paint: "free" }))
    .filter(({ start, end }) => end > start)
  const blocks = [...booked, ...chosen, ...clashes]

  const pct = (ms: number) => Math.min(100, Math.max(0, ((ms - dayStart) / (dayEnd - dayStart)) * 100))
  const ticks: number[] = []
  for (let at = dayStart; at <= dayEnd; at += 2 * HOUR_MS) ticks.push(at)
  const hours: number[] = []
  for (let at = dayStart + HOUR_MS; at < dayEnd; at += HOUR_MS) hours.push(at)
  const place = ({ start, end }: Block) => ({ left: `${pct(start)}%`, width: `${pct(end) - pct(start)}%` })

  const has = (paint: Block["paint"]) => blocks.some((block) => block.paint === paint)
  const legend: [string, string][] = [
    ["Free", PAINT.free],
    ...(has("taken") ? [["Booked", PAINT.taken] as [string, string]] : []),
    ...(has("waiting") ? [["Request to answer", PAINT.waiting] as [string, string]] : []),
    ...(has("blocked") ? [["Blocked", PAINT.blocked] as [string, string]] : []),
    ...(has("chosen") ? [["This booking", PAINT.chosen] as [string, string]] : []),
  ]

  return (
    <div aria-hidden="true" className="select-none">
      {/* The white ground is what cannot be booked: closed, or over. */}
      <div className="relative h-12 overflow-hidden rounded-md border border-border bg-background">
        {free.map((block) => (
          <div key={block.start} className={cn("absolute inset-y-0", PAINT.free)} style={place(block)} />
        ))}
        {hours.map((at) => (
          <div key={at} className="absolute inset-y-0 w-px bg-background" style={{ left: `${pct(at)}%` }} />
        ))}
        {blocks.map((block, index) => (
          // Two bookings can start together, so no time is a key.
          <div key={index} className={cn("absolute inset-y-1 rounded-sm", PAINT[block.paint])} style={place(block)} />
        ))}
      </div>
      <div className="relative mt-1 h-4 text-xs text-muted-foreground">
        {ticks.map((at) => (
          <span
            key={at}
            className={cn("absolute tabular-nums", at === dayStart ? "" : at === dayEnd ? "-translate-x-full" : "-translate-x-1/2")}
            style={{ left: `${pct(at)}%` }}
          >
            {formatTimeOfDay(new Date(at).toISOString(), timeZone)}
          </span>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {legend.map(([name, paint]) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className={cn("h-3.5 w-5 rounded-sm", paint)} />
            {name}
          </span>
        ))}
      </p>
    </div>
  )
}
