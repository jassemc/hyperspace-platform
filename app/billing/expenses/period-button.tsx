"use client"

import { useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { CalendarDays, ChevronDown } from "lucide-react"
import { lastDays, type DateRange } from "@/app/reports/report-range"
import { listButton } from "@/components/list-button"
import { DateShortcuts } from "@/components/pickers/date-panel"
import { nextRange } from "@/components/pickers/day-range"
import { RangeCalendar } from "@/components/pickers/range-calendar"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatCalendarDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { monthBefore, monthRange, periodQuery, periodText } from "./expense-values"

/** The days the list covers: a whole month, or any first and last day. */
export function PeriodButton({
  period,
  today,
  text = periodText(period, today),
  toQuery = periodQuery,
  shortcuts,
}: Readonly<{
  period: DateRange
  today: string
  /** For a list that names its days another way, or says other things in its address. */
  text?: string
  toQuery?: (range: DateRange, today: string) => Record<string, string>
  shortcuts?: [string, DateRange][]
}>) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const [loading, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  /** A first day still waiting for its last one. */
  const [first, setFirst] = useState<string | null>(null)

  const show = (next: boolean) => {
    setFirst(null)
    setOpen(next)
  }
  const choose = (range: DateRange) => {
    show(false)
    const params = new URLSearchParams(searchParams.toString())
    for (const key of ["month", "from", "to", "page"]) params.delete(key)
    for (const [key, value] of Object.entries(toQuery(range, today))) params.set(key, value)
    const query = params.toString()
    startTransition(() => router.replace(query ? `?${query}` : pathname))
  }
  const pick = (day: string) => {
    const { from, to } = nextRange(first ? { from: first, to: null } : null, day)
    if (to) choose({ from, to })
    else setFirst(from)
  }

  return (
    <Popover open={open} onOpenChange={show}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-label={`Dates: ${text}`}
          aria-busy={loading}
          className={cn(listButton, "min-w-0 gap-2 px-3.5 tabular-nums aria-busy:opacity-60")}
        >
          <CalendarDays aria-hidden className="size-4 text-primary" />
          <span className="truncate">{text}</span>
          <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        aria-label="Choose the dates"
        className="max-h-(--radix-popover-content-available-height) w-88 max-w-[calc(100vw-2rem)] space-y-3 overflow-y-auto rounded-xl"
      >
        <DateShortcuts
          shortcuts={
            shortcuts ?? [
              ["This month", monthRange(undefined, today)],
              ["Last month", monthRange(monthBefore(today), today)],
              ["Last 90 days", lastDays(today, 90)],
              ["This year", { from: `${today.slice(0, 4)}-01-01`, to: today }],
            ]
          }
          onPick={choose}
        />
        <RangeCalendar
          range={first ? { from: first, to: null } : period}
          today={today}
          max={today}
          onPick={pick}
          onWholeMonth={(month) => choose(monthRange(month, today))}
        />
        <div className="flex min-h-11 items-center justify-between gap-3 border-t pt-3">
          <p role="status" className="text-sm text-muted-foreground">
            {first ? `${formatCalendarDate(first)}. Click a last day, or Done.` : "Click a first and a last day."}
          </p>
          {first && (
            <Button type="button" size="touch" onClick={() => choose({ from: first, to: first })}>
              Done
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
