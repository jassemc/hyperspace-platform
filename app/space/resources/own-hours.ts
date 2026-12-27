import { hoursProblem, readHours } from "@/app/settings/locations/opening-hours"
import { DAY_LABELS, WEEK_DAYS } from "@/app/settings/locations/location-meta"
import { text } from "@/lib/action-state"
import type { WeeklyOpeningHoursDto } from "@/lib/service/HsService"

/** Why a room cannot have these hours of its own, or null. */
export function ownHoursProblem(hours: WeeklyOpeningHoursDto): string | null {
  if (!WEEK_DAYS.some((day) => hours[day]?.length)) return "Open at least one day, or choose \"Same as the space\"."
  const unfinished = WEEK_DAYS.find((day) => hours[day]?.some(({ open, close }) => !open || !close))
  if (unfinished) return `Fill in the times on ${DAY_LABELS[unfinished]}.`
  return hoursProblem(hours)
}

/** Null follows the space. Undefined was not asked, so the room keeps what it has. */
export function readOwnHours(formData: FormData): WeeklyOpeningHoursDto | null | undefined {
  const posted = text(formData, "bookingTimes") ?? ""
  return posted === "null" ? null : readHours(posted)
}
