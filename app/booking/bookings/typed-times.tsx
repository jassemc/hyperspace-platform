import { TimePicker } from "@/components/pickers/time-picker"
import type { DayWindows } from "@/lib/slots"
import { openTimes } from "./open-times"
import { applyHalf, endOn, type SlotDraft } from "./slot-draft"

/** Any start and end in the opening hours of `date`, for a booking of another length. */
export function TypedTimes({
  date,
  days,
  value,
  onChange,
}: Readonly<{
  date: string
  days: DayWindows[] | undefined
  value: SlotDraft | null
  onChange: (value: SlotDraft | null) => void
}>) {
  const start = value?.startsAt.slice(11) ?? ""
  const end = value?.endsAt.slice(11) ?? ""
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4">
      <div className="grid gap-2">
        <span aria-hidden className="font-semibold">Starts</span>
        <TimePicker
          label="Starts"
          value={start}
          times={openTimes(days, date, "start")}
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
