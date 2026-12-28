"use client"

import { useState } from "react"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { DayPanel } from "@/components/pickers/date-panel"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { CALENDAR_VIEWS, stepDate, titleFor } from "./calendar-state"
import { addDays, addMonths, type CalendarView } from "./types"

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
        {/* The panel brings its own frame. */}
        <PopoverContent align="start" collisionPadding={16} className="w-88 max-w-[calc(100vw-2rem)] border-0 bg-transparent p-0 shadow-none">
          <DayPanel
            title="Go to a day"
            day={date}
            today={today}
            shortcuts={[
              ["Today", today],
              ["Next week", addDays(today, 7)],
              ["Next month", addMonths(today, 1)],
            ]}
            onPick={(day) => {
              onGo({ date: day })
              setPicking(false)
            }}
            onClose={() => setPicking(false)}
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
