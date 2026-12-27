import type { ClosedDayDto, LocationDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { DAY_LABELS, WEEK_DAYS, type WeekDay } from "./location-meta"

const minutes = (time: string) => {
  const [hours, rest] = time.split(":").map(Number)
  return hours * 60 + rest
}
const clock = (at: number) => `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`

export interface WeekRow {
  day: WeekDay
  label: string
  /** "09:00 to 13:00, 14:00 to 19:00" or "Closed". */
  hours: string
  /** Where the open times sit on the strip, in percent. */
  bars: { left: number; width: number }[]
}

/** The week as seven strips over the same hours; null when it is never open. */
export function weekOf(openingHours: WeeklyOpeningHoursDto | null | undefined): { rows: WeekRow[]; from: string; to: string } | null {
  const windows = WEEK_DAYS.flatMap((day) => openingHours?.[day] ?? [])
  if (windows.length === 0) return null
  const from = Math.min(...windows.map(({ open }) => minutes(open)))
  const to = Math.max(...windows.map(({ close }) => minutes(close)))
  const percent = (length: number) => (length / (to - from)) * 100
  return {
    from: clock(from),
    to: clock(to),
    rows: WEEK_DAYS.map((day) => {
      const open = (openingHours?.[day] ?? []).toSorted((a, b) => a.open.localeCompare(b.open))
      return {
        day,
        label: DAY_LABELS[day],
        hours: open.map((window) => `${window.open} to ${window.close}`).join(", ") || "Closed",
        bars: open.map((window) => ({
          left: percent(minutes(window.open) - from),
          width: percent(minutes(window.close) - minutes(window.open)),
        })),
      }
    }),
  }
}

/** The days off still to come, the next one first, each yearly one at its next date. */
export function comingDaysOff(closedDays: ClosedDayDto[] | null | undefined, today: string) {
  return (closedDays ?? [])
    .map(({ from, to, description, occurrence }) => {
      if (occurrence !== "yearly") return { from, to, description, yearly: false }
      // A range over New Year ends in the year after it starts.
      const span = Number(to.slice(0, 4)) - Number(from.slice(0, 4))
      const inYear = (year: number) => ({ from: `${year}${from.slice(4)}`, to: `${year + span}${to.slice(4)}` })
      const year = Number(today.slice(0, 4))
      const next = [year - 1, year, year + 1].map(inYear).find((range) => range.to >= today) ?? inYear(year + 1)
      return { ...next, description, yearly: true }
    })
    .filter(({ to }) => to >= today)
    .toSorted((a, b) => a.from.localeCompare(b.from))
}

/** `formattedAddress` overrides the composed parts when there is one. */
export function addressLine(address: LocationDto["address"] | null | undefined): string {
  if (!address) return ""
  if (address.formattedAddress) return address.formattedAddress
  const town = [address.zip, address.city].filter(Boolean).join(" ")
  return [address.street, town, address.state, address.country].filter(Boolean).join(", ")
}
