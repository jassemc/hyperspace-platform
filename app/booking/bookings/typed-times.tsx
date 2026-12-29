import { TimePicker } from "@/components/pickers/time-picker"
import type { DayWindows } from "@/lib/slots"
import { openStarts, openTimes } from "./open-times"
import { applyHalf, endOn, type SlotDraft } from "./slot-draft"

/** Any start and end in the opening hours of `date`, for a booking of another length. */
export function TypedTimes({
  date,
  days,
  earliest,
  value,
  onChange,
}: Readonly<{
  date: string
  days: DayWindows[] | undefined
  /** The first start that is not over; null when any will do. */
  earliest: string | null
  value: SlotDraft | null
  onChange: (value: SlotDraft | null) => void
}>) {
  const start = value?.startsAt.slice(11) ?? ""
  const end = value?.endsAt.slice(11) ?? ""
  const starts = openStarts(days, date, earliest)
  if (starts.length === 0 && !value) return <p className="text-muted-foreground">No time is left on this day. Choose another day.</p>
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4">
      <div className="grid gap-2">
        <span aria-hidden className="font-semibold">Starts</span>
        <TimePicker
          label="Starts"
          value={start}
          times={starts}
          onChange={(time) => onChange(applyHalf(value, "startsAt", `${date}T${time}`))}
        />
      </div>
      <div className="grid gap-2">
        <span aria-hidden className="font-semibold">Ends</span>
        <TimePicker
          label="Ends"
          value={end}
          times={openTimes(days, date, "end").filter((time) => time > start || time === "00:00")}
          onChange={(time) => onChange(applyHalf(value, "endsAt", endOn(date, time)))}
        />
      </div>
    </div>
  )
}
