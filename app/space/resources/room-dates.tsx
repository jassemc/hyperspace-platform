"use client"

import { useRef, useState } from "react"
import { CalendarDays, X } from "lucide-react"
import { addDays, addMonths, todayIn } from "@/components/booking/calendar/types"
import { DatePanel } from "@/components/pickers/date-panel"
import type { DayRange } from "@/components/pickers/day-range"
import { Button } from "@/components/ui/button"
import type { AvailabilityPeriodDto } from "@/lib/service/HsService"
import { rangeText, toPeriod, toRange } from "./room-period"

/** From when until when it can be used at all. Posts `availability` as instants: the server's own clock is in another zone. */
export function RoomDates({
  periods,
  onChange,
  timeZone,
}: Readonly<{ periods: AvailabilityPeriodDto[]; onChange: (periods: AvailabilityPeriodDto[]) => void; timeZone: string }>) {
  /** The dates being picked; the one after the last is new. */
  const [picking, setPicking] = useState<number | null>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const set = (index: number, range: DayRange) => {
    const next = [...periods]
    next[index] = toPeriod(range, timeZone, periods[index])
    onChange(next)
  }
  const remove = (index: number) => {
    onChange(periods.filter((_, at) => at !== index))
    setPicking(null)
    // The button that was used goes away with the dates.
    requestAnimationFrame(() => addButton.current?.focus())
  }
  const today = todayIn(timeZone)
  const calendar = (index: number) => {
    const range = periods[index] ? toRange(periods[index], timeZone) : null
    const text = range && rangeText(periods[index], timeZone)
    const from = range?.from ?? today
    return (
      <DatePanel
        range={range}
        status={!range ? "Click the first day." : range.to ? text! : `${text}. Click a last day if it ends.`}
        today={today}
        goesOn
        shortcuts={[
          ["From today", { from: today, to: null }],
          ["From tomorrow", { from: addDays(today, 1), to: null }],
          ["1 month", { from, to: addDays(addMonths(from, 1), -1) }],
        ]}
        onPick={(picked) => set(index, picked)}
        onRemove={() => remove(index)}
        onClose={() => setPicking(null)}
      />
    )
  }

  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-bold">Dates</legend>
      <p className="mt-1 text-sm text-muted-foreground">
        {periods.length === 0
          ? "It can be used on any date. Choose dates if it opens later, or only for a while."
          : "It can only be used on these dates."}
      </p>
      <input type="hidden" name="availability" value={JSON.stringify(periods)} />
      <div className="mt-3 grid justify-items-start gap-2">
        {periods.map((period, index) => {
          const text = rangeText(period, timeZone)
          return (
            <div key={index} className="w-full">
              <div className="inline-flex max-w-full items-center rounded-xl bg-secondary">
                <button
                  type="button"
                  aria-expanded={picking === index}
                  aria-label={`Change the dates: ${text}`}
                  onClick={() => setPicking(picking === index ? null : index)}
                  className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-xl py-1.5 pl-3.5 text-left font-semibold outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <CalendarDays aria-hidden className="size-5 shrink-0 text-primary" />
                  {text}
                </button>
                <button
                  type="button"
                  aria-label={`Remove the dates: ${text}`}
                  onClick={() => remove(index)}
                  className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </div>
              {picking === index && calendar(index)}
            </div>
          )
        })}
        {picking === periods.length ? (
          calendar(periods.length)
        ) : (
          <Button ref={addButton} type="button" variant="outline" size="touch" onClick={() => setPicking(periods.length)}>
            <CalendarDays aria-hidden className="size-5" />
            {periods.length === 0 ? "Choose dates" : "Add more dates"}
          </Button>
        )}
      </div>
    </fieldset>
  )
}
