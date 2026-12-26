"use client"

import { useState } from "react"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { CALENDAR_VIEWS, stepDate, titleFor } from "./calendar-state"
import type { CalendarView } from "./types"

/** The picker works in the reader's zone; only the day itself goes in and out. */
function toPicker(value: string): Date {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}
const fromPicker = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-")

const LABELS: Record<CalendarView, string> = { day: "Day", week: "Week", month: "Month" }

/** Which days are shown, how to move on, and how many at once. */
export function CalendarToolbar({
  view,
  date,
  today,
  onGo,
}: Readonly<{
  view: CalendarView
  date: string
  today: string
  onGo: (changes: Record<string, string | null>) => void
}>) {
  const [picking, setPicking] = useState(false)
  const title = titleFor(view, date, today)
  const pickerDay = "size-11 rounded-md hover:bg-accent inline-flex items-center justify-center"

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <Popover open={picking} onOpenChange={setPicking}>
        <h2 className="min-w-0">
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`${title}, choose another date`}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md text-left text-[1.75rem] leading-tight font-extrabold tracking-tight focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-white md:text-4xl"
            >
              {title}
              <ChevronDown className="size-6 shrink-0" aria-hidden="true" />
            </button>
          </PopoverTrigger>
        </h2>
        <PopoverContent align="start">
          <DayPicker
            mode="single"
            required
            weekStartsOn={1}
            selected={toPicker(date)}
            defaultMonth={toPicker(date)}
            today={toPicker(today)}
            onSelect={(picked) => {
              onGo({ date: fromPicker(picked) })
              setPicking(false)
            }}
            showOutsideDays
            classNames={{
              root: "relative",
              months: "flex flex-col",
              month_caption: "flex items-center justify-center h-11 font-bold",
              nav: "flex items-center justify-between absolute w-full h-11",
              button_previous: pickerDay,
              button_next: pickerDay,
              month_grid: "w-full border-collapse",
              weekdays: "flex",
              weekday: "text-muted-foreground w-11 text-sm font-normal",
              week: "flex w-full",
              day: "size-11 p-0",
              day_button: cn(pickerDay, "cursor-pointer"),
              today: "font-bold text-primary",
              selected:
                "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary",
              outside: "text-muted-foreground",
            }}
          />
        </PopoverContent>
      </Popover>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          <Button
            variant="sky"
            size="touch"
            className="w-11 px-0"
            aria-label={`Previous ${view}`}
            onClick={() => onGo({ date: stepDate(view, date, -1) })}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Button variant="sky" size="touch" onClick={() => onGo({ date: null })}>
            Today
          </Button>
          <Button
            variant="sky"
            size="touch"
            className="w-11 px-0"
            aria-label={`Next ${view}`}
            onClick={() => onGo({ date: stepDate(view, date, 1) })}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
        <div role="group" aria-label="Days shown" className="flex rounded-lg border-2 border-white">
          {CALENDAR_VIEWS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => onGo({ calendarView: value === "day" ? null : value })}
              className={cn(
                "h-10 cursor-pointer px-3.5 font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white",
                view === value ? "rounded-md bg-white text-foreground" : "hover:bg-white/15",
              )}
            >
              {LABELS[value]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
