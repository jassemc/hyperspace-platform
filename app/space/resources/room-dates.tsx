"use client"

import { useEffect, useRef, useState } from "react"
import { CalendarDays, X } from "lucide-react"
import { addDays, addMonths, todayIn } from "@/components/booking/calendar/types"
import { RangeCalendar } from "@/components/form/range-calendar"
import { Button } from "@/components/ui/button"
import type { AvailabilityPeriodDto } from "@/lib/service/HsService"
import { nextRange, rangeText, toPeriod, toRange, type DayRange } from "./room-period"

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
  const calendar = (index: number) => (
    <DatePanel
      range={periods[index] ? toRange(periods[index], timeZone) : null}
      text={periods[index] ? rangeText(periods[index], timeZone) : null}
      today={todayIn(timeZone)}
      onPick={(range) => set(index, range)}
      onRemove={() => remove(index)}
      onClose={() => setPicking(null)}
    />
  )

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

/** The booking page's calendar panel. It opens in the form, not over it, where the window would cut it off. */
function DatePanel({
  range,
  text,
  today,
  onPick,
  onRemove,
  onClose,
}: Readonly<{
  range: DayRange | null
  text: string | null
  today: string
  onPick: (range: DayRange) => void
  onRemove: () => void
  onClose: () => void
}>) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest" })
  }, [])
  const tomorrow = addDays(today, 1)
  const from = range?.from ?? today
  const shortcuts: [string, DayRange][] = [
    ["From today", { from: today, to: null }],
    ["From tomorrow", { from: tomorrow, to: null }],
    ["1 month", { from, to: addDays(addMonths(from, 1), -1) }],
  ]

  return (
    <div
      ref={panel}
      role="group"
      aria-label="Choose the dates"
      data-own-escape
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="mt-2 w-full max-w-[22rem] scroll-my-4 rounded-3xl bg-background px-4 pt-4 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.45)] ring-1 ring-foreground/10"
    >
      <p className="text-lg font-bold">Choose the dates</p>
      <p role="status" className="mt-0.5 min-h-5 text-sm text-muted-foreground">
        {!range ? "Click the first day." : range.to ? text : `${text}. Click a last day if it ends.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {shortcuts.map(([name, value]) => (
          <button
            key={name}
            type="button"
            onClick={() => onPick(value)}
            className="h-9 cursor-pointer rounded-full px-3 text-sm font-semibold outline-none ring-1 ring-foreground/15 transition-colors hover:bg-secondary hover:ring-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <RangeCalendar range={range} today={today} onPick={(day) => onPick(nextRange(range, day))} />
      </div>
      <div className="mt-2 flex items-center justify-between border-t py-3">
        <Button type="button" variant="ghost" size="touch" className="-ml-1 rounded-full px-2 text-primary" onClick={range ? onRemove : onClose}>
          {range ? "Clear dates" : "Cancel"}
        </Button>
        <Button type="button" size="touch" className="rounded-full px-6" disabled={!range} onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  )
}
