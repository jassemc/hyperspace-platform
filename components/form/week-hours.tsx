"use client"

import { DAY_LABELS, WEEK_DAYS, type WeekDay } from "@/app/settings/locations/location-meta"
import { CheckField } from "@/components/form/fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { TimeWindowDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"

/** The opening hours of a week, posted as `name`. A ticked day is open, and can have a break. */
export function WeekHours({
  name,
  hours,
  onChange,
}: Readonly<{ name: string; hours: WeeklyOpeningHoursDto; onChange: (hours: WeeklyOpeningHoursDto) => void }>) {
  const setDay = (day: WeekDay, windows: TimeWindowDto[]) => onChange({ ...hours, [day]: windows })
  /** A new day opens like the last open one before it, so a normal week is quick to fill. */
  const usual = (day: WeekDay): TimeWindowDto[] => {
    const before = WEEK_DAYS.slice(0, WEEK_DAYS.indexOf(day)).reverse().find((other) => hours[other]?.length)
    return before ? hours[before]!.map((window) => ({ ...window })) : [{ open: "09:00", close: "18:00" }]
  }

  return (
    <>
      <input type="hidden" name={name} value={JSON.stringify(hours)} />
      <div className="mt-2">
        {WEEK_DAYS.map((day) => {
          const windows = hours[day] ?? []
          const setTime = (index: number, patch: Partial<TimeWindowDto>) =>
            setDay(day, windows.map((window, at) => (at === index ? { ...window, ...patch } : window)))
          return (
            <div key={day} className="grid items-start gap-x-4 border-b py-1.5 sm:grid-cols-[9rem_1fr]">
              <CheckField checked={windows.length > 0} onChange={(event) => setDay(day, event.target.checked ? usual(day) : [])}>
                {DAY_LABELS[day]}
              </CheckField>
              {windows.length === 0 ? (
                <p className="hidden min-h-11 content-center text-muted-foreground sm:grid">Closed</p>
              ) : (
                <div className="grid gap-2">
                  {windows.map((window, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2">
                      <Input
                        type="time"
                        required
                        value={window.open}
                        onChange={(event) => setTime(index, { open: event.target.value })}
                        aria-label={`${DAY_LABELS[day]}, opens${index > 0 ? " again" : ""}`}
                        className="h-11 w-32 md:text-base"
                      />
                      <span aria-hidden>to</span>
                      <Input
                        type="time"
                        required
                        value={window.close}
                        onChange={(event) => setTime(index, { close: event.target.value })}
                        aria-label={`${DAY_LABELS[day]}, closes${index > 0 ? " again" : ""}`}
                        className="h-11 w-32 md:text-base"
                      />
                      {index > 0 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="touch"
                          aria-label={`Remove the second time on ${DAY_LABELS[day]}`}
                          onClick={() => setDay(day, windows.filter((_, at) => at !== index))}
                        >
                          Remove
                        </Button>
                      ) : (
                        windows.length === 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="touch"
                            className="text-primary"
                            aria-label={`Add a break on ${DAY_LABELS[day]}`}
                            onClick={() => setDay(day, [window, { open: "", close: "" }])}
                          >
                            Add a break
                          </Button>
                        )
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
