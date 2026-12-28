"use client"

import { useState } from "react"
import { todayIn } from "@/components/booking/calendar/types"
import { DatePanel } from "@/components/pickers/date-panel"
import { DayButton, useDayPanel } from "@/components/pickers/day-button"
import type { DayRange } from "@/components/pickers/day-range"
import { lastDays, rangeText, toDays, toInstants, type DateRangeValue } from "@/components/pickers/range-filter"

/**
 * Narrows a list to some days. The zone is the caller's: a location's when
 * there is one in scope, otherwise the reader's own. The server does not
 * decide it, since an opportunity has no location.
 */
export function DateRangeFilter({
  label,
  fromValue,
  toValue,
  timeZone,
  presets = [],
  onChange,
}: Readonly<{
  label: string
  fromValue?: string
  toValue?: string
  timeZone: string
  presets?: { label: string; days: number }[]
  onChange: (value: DateRangeValue) => void
}>) {
  const { open, field, button, toggle, close } = useDayPanel()
  /** A first day still waiting for its last one. The list is only asked for whole ranges. */
  const [first, setFirst] = useState<DayRange | null>(null)
  const today = todayIn(timeZone)
  const days = toDays(fromValue, toValue, timeZone)
  const chosen = days.from ? { from: days.from, to: days.to || null } : null
  const range = first ?? chosen

  const apply = (picked: DayRange) => {
    setFirst(null)
    onChange(toInstants(picked, timeZone))
  }
  const clear = () => {
    setFirst(null)
    onChange({})
  }

  return (
    <div ref={field} role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-bold">{label}</p>
      <DayButton
        ref={button}
        label={label}
        text={rangeText(days)}
        placeholder="Any date"
        open={open}
        onClick={() => {
          setFirst(null)
          toggle()
        }}
        onClear={clear}
      />
      {open && (
        <DatePanel
          range={range}
          status={first ? `${rangeText({ from: first.from, to: first.from })}. Click a last day, or Done.` : rangeText(days) || "Click the first day."}
          today={today}
          shortcuts={presets.map((preset) => [preset.label, lastDays(preset.days, today)])}
          goesOn={!first && !days.to}
          onPick={(picked) => {
            if (!picked.to) return setFirst(picked)
            apply(picked)
            close()
          }}
          onRemove={() => {
            clear()
            close()
          }}
          onClose={() => {
            setFirst(null)
            close()
          }}
          onDone={() => {
            if (first) apply(first)
            close()
          }}
        />
      )}
    </div>
  )
}
