"use client"

import { Fragment, useId, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useReportNavigation } from "./report-navigation"
import { activeChoice, fitMonths, monthBeside, periodInWords, QUICK_CHOICES, quickChoice, readPeriod, yearOf, type QuickChoice } from "./report-period"
import { monthYear } from "./report-range"

const CHOICE_LABELS: Record<QuickChoice, string> = {
  "this-month": "This month",
  "last-month": "Last month",
  "this-year": "This year",
  "last-year": "Last year",
  "last-6": "Last 6 months",
  "last-12": "Last 12 months",
}

/** The years always offered for a chosen month, the running one included. */
const YEARS = 5

interface Months {
  from: string
  to: string
}

/** The period in words, and the button that opens the choice of another one. */
export function PeriodPicker({
  fromMonth,
  toMonth,
  current,
  active,
}: Readonly<{ fromMonth: string; toMonth: string; current: string; active: QuickChoice | null }>) {
  const { asked, pending, go } = useReportNavigation()
  const [open, setOpen] = useState(false)
  // Only the month of this day is read.
  const today = `${current}-01`
  const period = pending
    ? readPeriod(asked.get("from") ?? undefined, asked.get("to") ?? undefined, today)
    : readPeriod(fromMonth, toMonth, today)
  const choice = pending ? activeChoice(period, today) : active

  const show = ({ from, to }: Months) => {
    setOpen(false)
    if (from !== period.fromMonth || to !== period.toMonth) go({ from, to })
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-1">
        {period.daily && <MonthStep label="Month before" month={monthBeside(period, -1)} onShow={show} />}
        <p className="text-muted-foreground md:text-lg">{periodInWords(period)}</p>
        {period.daily && <MonthStep label="Month after" month={monthBeside(period, 1)} onShow={show} />}
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="touch">
            Period: {choice ? CHOICE_LABELS[choice].toLowerCase() : "chosen months"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          collisionPadding={16}
          aria-label="Choose a period"
          className="w-88 max-w-[calc(100vw-2rem)] space-y-4 rounded-xl p-4"
        >
          <div className="grid grid-cols-2 gap-2">
            {QUICK_CHOICES.map((value) => (
              <Button
                key={value}
                variant={value === choice ? "secondary" : "outline"}
                className={value === choice ? "border border-primary" : undefined}
                size="touch"
                aria-pressed={value === choice}
                onClick={() => show(quickChoice(value, today))}
              >
                {CHOICE_LABELS[value]}
              </Button>
            ))}
          </div>
          <ChosenMonths shown={{ from: period.fromMonth, to: period.toMonth }} current={current} onShow={show} />
        </PopoverContent>
      </Popover>
    </div>
  )
}

/** Goes from one month to the one beside it. */
function MonthStep({
  label,
  month,
  onShow,
}: Readonly<{ label: string; month: string | null; onShow: (months: Months) => void }>) {
  const Icon = label === "Month before" ? ChevronLeft : ChevronRight
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-11"
      aria-label={label}
      disabled={!month}
      onClick={() => month && onShow({ from: month, to: month })}
    >
      <Icon className="size-5" />
    </Button>
  )
}

/** Starts from the months on show each time the panel opens. */
function ChosenMonths({
  shown,
  current,
  onShow,
}: Readonly<{ shown: Months; current: string; onShow: (months: Months) => void }>) {
  const id = useId()
  const [months, setMonths] = useState(shown)
  const years = yearsOffered(shown, current)

  return (
    <div className="space-y-3 border-t pt-3">
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
        {(["from", "to"] as const).map((end) => (
          <Fragment key={end}>
            <label htmlFor={`${id}-${end}`} className="font-semibold">
              {end === "from" ? "From" : "To"}
            </label>
            <NativeSelect
              id={`${id}-${end}`}
              className="h-11 md:text-base"
              value={months[end]}
              onChange={(event) => setMonths(fitMonths({ ...months, [end]: event.target.value }, end))}
            >
              {years.map(({ year, months: names }) => (
                <optgroup key={year} label={year}>
                  {names.map((month) => (
                    <option key={month} value={month}>
                      {monthYear(month)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </NativeSelect>
          </Fragment>
        ))}
      </div>
      <Button size="touch" className="w-full" onClick={() => onShow(months)}>
        Show these months
      </Button>
    </div>
  )
}

/** Latest first, without a gap. A link may start before the usual years: the list then goes back to it. */
function yearsOffered({ from }: Months, current: string): { year: string; months: string[] }[] {
  const latest = yearOf(current)
  const earliest = Math.min(yearOf(from), latest - YEARS + 1)

  return Array.from({ length: latest - earliest + 1 }, (_, index) => latest - index).map((year) => ({
    year: String(year),
    months: Array.from({ length: 12 }, (_, index) => `${year}-${String(12 - index).padStart(2, "0")}`).filter(
      (month) => month <= current,
    ),
  }))
}
