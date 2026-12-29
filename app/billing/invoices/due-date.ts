import { addDays } from "@/components/booking/calendar/types"
import { formatCalendarDate } from "@/lib/format"

/** When a new invoice is due if nobody picks a date. `days` is undefined when the settings could not be loaded. */
export function dueWithoutChoice(days: number | undefined, today: string): { label: string; hint: string } {
  if (days === undefined) return { label: "As in Settings", hint: "Leave it empty to use the days to pay from Settings." }
  if (days === 0) return { label: "Today", hint: "Leave it empty and it is due today." }
  return {
    label: formatCalendarDate(addDays(today, days)),
    hint: `Leave it empty and it is due in ${days === 1 ? "1 day" : `${days} days`}.`,
  }
}
