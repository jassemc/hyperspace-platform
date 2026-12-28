"use client"

import { useState, type ReactNode } from "react"
import { Plus, X } from "lucide-react"
import {
  closeAt,
  daysText,
  fromGroups,
  joinGroup,
  LAST_TIME,
  moveBreak,
  openAt,
  pickDays,
  removeBreak,
  splitForBreak,
  toggleDay,
  toGroups,
  type DayGroup,
} from "@/app/settings/locations/day-groups"
import { DAY_LABELS, WEEK_DAYS, type WeekDay } from "@/app/settings/locations/location-meta"
import { hoursText } from "@/app/settings/locations/week"
import { HALF_HOURS } from "@/components/booking/calendar/types"
import { TimePicker } from "@/components/pickers/time-picker"
import { Button } from "@/components/ui/button"
import type { TimeWindowDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"

/** The usual weeks, one click each. */
const USUAL_WEEKS: WeekDay[][] = [[...WEEK_DAYS], WEEK_DAYS.slice(0, 5), WEEK_DAYS.slice(0, 6)]

/**
 * The opening hours of a week: the usual ones, and others for some days. It keeps
 * its own state, so give it a new `key` to start from another week.
 */
export function WeekHours({
  hours,
  onChange,
  daysOff,
}: Readonly<{
  hours: WeeklyOpeningHoursDto
  onChange: (hours: WeeklyOpeningHoursDto) => void
  /** What the days off are called, as in "Closed on Sunday, and on …". */
  daysOff: string
}>) {
  // Kept here and not read back from the week: hours without a day yet are not in it,
  // and two sets that meet for a moment must not melt into one under the cursor.
  const [groups, setGroups] = useState(() => toGroups(hours))
  const change = (next: DayGroup[]) => {
    setGroups(next)
    onChange(fromGroups(next))
  }
  const closed = daysText(WEEK_DAYS.filter((day) => !groups.some(({ days }) => days.includes(day))))

  return (
    <div>
      {groups.map((group, index) => (
        <Hours
          key={index}
          group={group}
          groups={groups}
          first={index === 0}
          onToggle={(day) => change(toggleDay(groups, index, day))}
          onChange={(windows) => change(groups.map((other, at) => (at === index ? { ...other, windows } : other)))}
          onPick={(days) => change(pickDays(groups, days))}
          onRemove={() => change(joinGroup(groups, index))}
        />
      ))}
      {/* Hours without a day are already there to be used. */}
      {groups.length < WEEK_DAYS.length && groups.every(({ days }) => days.length > 0) && (
        <Button
          type="button"
          variant="outline"
          size="touch"
          onClick={() => change([...groups, { days: [], windows: groups[0].windows.map((window) => ({ ...window })) }])}
        >
          <Plus aria-hidden className="size-4" />
          Other hours for some days
        </Button>
      )}
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {closed === "Every day" ? "Closed every day." : closed ? `Closed on ${closed}, and on ${daysOff}.` : `Closed only on ${daysOff}.`}
      </p>
    </div>
  )
}

/** One set of hours and the days that have it. */
function Hours({
  group: { days, windows },
  groups,
  first,
  onToggle,
  onPick,
  onChange,
  onRemove,
}: Readonly<{
  group: DayGroup
  groups: DayGroup[]
  first: boolean
  onToggle: (day: WeekDay) => void
  onPick: (days: WeekDay[]) => void
  onChange: (windows: TimeWindowDto[]) => void
  onRemove: () => void
}>) {
  const name = first ? "Usual hours" : `Other hours${days.length > 0 ? `, ${daysText(days)}` : ""}`
  const last = windows[windows.length - 1]
  const split = windows.length === 1 && splitForBreak(windows[0])
  const between = (from: string, to: string) => HALF_HOURS.filter((time) => time > from && time < to)

  return (
    <div role="group" aria-label={name} className={cn("pb-5", !first && "border-t pt-4")}>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="font-bold">{first ? "Open on" : days.length > 0 ? "Other hours on" : "Click the days with other hours"}</p>
        {first ? (
          <div className="flex flex-wrap gap-2">
            {USUAL_WEEKS.map((week) => (
              <button
                key={week.length}
                type="button"
                onClick={() => onPick(week)}
                className="h-9 cursor-pointer rounded-full px-3 text-sm font-semibold outline-none ring-1 ring-foreground/15 transition-colors hover:bg-secondary hover:ring-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {daysText(week).replaceAll(/([A-Z][a-z]{2})[a-z]*day/g, "$1")}
              </button>
            ))}
          </div>
        ) : (
          <Button type="button" variant="ghost" size="touch" className="-mr-3 px-3 text-destructive" onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-2">
        {WEEK_DAYS.map((day) => {
          const on = days.includes(day)
          const elsewhere = on ? undefined : groups.find((other) => other.days.includes(day))
          return (
            <button
              key={day}
              type="button"
              aria-pressed={on}
              aria-label={`${DAY_LABELS[day]}${elsewhere ? `, now ${hoursText(elsewhere.windows)}` : on ? "" : ", closed"}`}
              onClick={() => onToggle(day)}
              className={cn(
                "grid h-14 cursor-pointer content-center rounded-2xl text-sm leading-tight font-semibold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:text-base",
                on ? "bg-primary text-primary-foreground" : "font-normal text-muted-foreground ring-1 ring-border ring-inset hover:bg-secondary",
                elsewhere && "bg-secondary"
              )}
            >
              {DAY_LABELS[day].slice(0, 3)}
              <span className="text-[0.6875rem] font-normal sm:text-xs">{on ? "Open" : !elsewhere ? "Closed" : elsewhere === groups[0] ? "Usual" : "Other"}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <Labelled label="Opens">
          <TimePicker label={`${name}, opens`} value={windows[0].open} times={HALF_HOURS} onChange={(time) => onChange(openAt(windows, time))} />
        </Labelled>
        <Labelled label="Closes">
          <TimePicker
            label={`${name}, closes`}
            value={last.close}
            times={[...HALF_HOURS.filter((time) => time > windows[0].open), LAST_TIME]}
            onChange={(time) => onChange(closeAt(windows, time))}
          />
        </Labelled>
        {windows.slice(1).map((after, index) => {
          const before = windows[index]
          return (
            <Labelled key={index} label="Break">
              <div className="flex items-center gap-2">
                <TimePicker
                  label={`${name}, break starts`}
                  value={before.close}
                  times={between(before.open, after.open)}
                  onChange={(from) => onChange(moveBreak(windows, index, { from }))}
                />
                <span className="text-muted-foreground">to</span>
                <TimePicker
                  label={`${name}, break ends`}
                  value={after.open}
                  times={between(before.close, after.close)}
                  onChange={(to) => onChange(moveBreak(windows, index, { to }))}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`${name}, remove the break`}
                  className="size-11 text-muted-foreground"
                  onClick={() => onChange(removeBreak(windows, index))}
                >
                  <X aria-hidden className="size-4" />
                </Button>
              </div>
            </Labelled>
          )
        })}
        {split && (
          <Labelled label="Break">
            <Button type="button" variant="outline" size="touch" onClick={() => onChange(split)}>
              <Plus aria-hidden className="size-4" />
              Add
              <span className="sr-only"> a break</span>
            </Button>
          </Labelled>
        )}
      </div>
    </div>
  )
}

/** The controls name themselves; this is for the eye. */
function Labelled({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="grid content-start justify-items-start gap-1.5">
      <span aria-hidden className="text-sm text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}
