import type { ReactNode } from "react"
import { formatTimeOfDay } from "@/lib/format"
import type { Slot } from "@/lib/slots"
import { cn } from "@/lib/utils"

const PERIODS = ["Morning", "Afternoon", "Evening"] as const

/** Wall-clock hour (0–23) of a UTC instant in a zone. */
function hourIn(iso: string, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone })
      .format(new Date(iso))
  )
}

function periodOf(slot: Slot, timeZone: string): (typeof PERIODS)[number] {
  const hour = hourIn(slot.startUtc, timeZone)
  return hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening"
}

export function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}m`
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

/** How long, then when: the starts the room is free for that long. */
export function FreeTimes({
  durations,
  duration,
  onDuration,
  slots,
  selected,
  onSelect,
  timeZone,
  empty,
}: Readonly<{
  durations: number[]
  duration: number
  onDuration: (minutes: number) => void
  slots: Slot[]
  selected: Slot | null
  onSelect: (slot: Slot) => void
  timeZone: string
  /** Shown instead of the starts when there are none. */
  empty: ReactNode
}>) {
  return (
    <>
      <div role="group" aria-label="How long" className="flex flex-wrap gap-2">
        {durations.map((option) => (
          <Choice key={option} active={option === duration} onClick={() => onDuration(option)}>
            {durationLabel(option)}
          </Choice>
        ))}
      </div>
      {slots.length === 0 ? (
        empty
      ) : (
        <div role="group" aria-label="Free start times" className="space-y-3">
          {PERIODS.map((period) => {
            const starts = slots.filter((slot) => periodOf(slot, timeZone) === period)
            if (starts.length === 0) return null
            return (
              <div key={period}>
                <h4 className="text-sm text-muted-foreground">{period}</h4>
                <div className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
                  {starts.map((slot) => (
                    <Choice key={slot.startUtc} active={selected?.startUtc === slot.startUtc} onClick={() => onSelect(slot)}>
                      {formatTimeOfDay(slot.startUtc, timeZone)}
                    </Choice>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

function Choice({
  active,
  onClick,
  children,
}: Readonly<{ active: boolean; onClick: () => void; children: ReactNode }>) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-lg border px-3 font-semibold tabular-nums outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
        active ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary hover:bg-accent"
      )}
    >
      {children}
    </button>
  )
}
