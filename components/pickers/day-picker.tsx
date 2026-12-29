"use client"

import { addDays } from "@/components/booking/calendar/types"
import { DayPanel } from "@/components/pickers/date-panel"
import { DayButton, useDayPanel } from "@/components/pickers/day-button"
import { businessToday, formatCalendarDate } from "@/lib/format"

export interface DayPickerProps {
  id?: string
  /** The question it answers, over the calendar. */
  title: string
  /** Posts the day, as `YYYY-MM-DD`. */
  name: string
  value: string
  onChange: (value: string) => void
  /** The first day that can be picked. */
  min?: string
  /** The last one. */
  max?: string
  placeholder?: string
  clearable?: boolean
  /** Blocks picking and clearing; the value is still posted. */
  disabled?: boolean
}

/** One day in a form. */
export function DayPicker({ id, title, name, value, onChange, min, max, placeholder = "Choose a day", clearable, disabled }: Readonly<DayPickerProps>) {
  const { open, field, button, toggle, close } = useDayPanel()
  const today = businessToday()
  const shortcuts: [string, string][] = [
    // Only for a day that cannot be later than some day: something that has happened.
    ...(max ? ([["Yesterday", addDays(today, -1)]] satisfies [string, string][]) : []),
    ["Today", today],
    ["Tomorrow", addDays(today, 1)],
  ]

  return (
    <div ref={field}>
      <input type="hidden" name={name} value={value} />
      <DayButton
        ref={button}
        id={id}
        text={value && formatCalendarDate(value)}
        placeholder={placeholder}
        open={open}
        disabled={disabled}
        onClick={toggle}
        onClear={clearable ? () => onChange("") : undefined}
      />
      {open && !disabled && (
        <DayPanel
          title={title}
          day={value}
          today={today}
          min={min}
          max={max}
          shortcuts={shortcuts.filter(([, day]) => (!min || day >= min) && (!max || day <= max))}
          onPick={(day) => {
            onChange(day)
            close()
          }}
          onClose={close}
        />
      )}
    </div>
  )
}
