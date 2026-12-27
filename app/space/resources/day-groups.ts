import { DAY_LABELS, WEEK_DAYS, type WeekDay } from "@/app/settings/locations/location-meta"
import { clock, hoursText, minutes } from "@/app/settings/locations/week"
import type { TimeWindowDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"

/** The same hours on some days of the week. */
export interface DayGroup {
  days: WeekDay[]
  windows: TimeWindowDto[]
}

const inWeek = (days: WeekDay[]) => WEEK_DAYS.filter((day) => days.includes(day))

/** The open days by their hours. With none open there are still hours to give to days. */
export function toGroups(week: WeeklyOpeningHoursDto): DayGroup[] {
  const groups = new Map<string, DayGroup>()
  for (const day of WEEK_DAYS) {
    const windows = week[day]
    if (!windows?.length) continue
    const same = groups.get(hoursText(windows))
    if (same) same.days.push(day)
    else groups.set(hoursText(windows), { days: [day], windows })
  }
  return groups.size > 0 ? [...groups.values()] : [{ days: [], windows: [{ open: "09:00", close: "18:00" }] }]
}

export function fromGroups(groups: DayGroup[]): WeeklyOpeningHoursDto {
  return Object.fromEntries(
    WEEK_DAYS.flatMap((day) => {
      const group = groups.find(({ days }) => days.includes(day))
      return group ? [[day, group.windows]] : []
    })
  )
}

/** Closes a day the group has. Any other day moves to it, so no day has two sets of hours. */
export function toggleDay(groups: DayGroup[], index: number, day: WeekDay): DayGroup[] {
  const had = groups[index].days.includes(day)
  return groups.map((group, at) => ({
    ...group,
    days: at === index && !had ? inWeek([...group.days, day]) : group.days.filter((other) => other !== day),
  }))
}

/** Drops a group, whose days take the hours of the first. */
export function joinGroup(groups: DayGroup[], index: number): DayGroup[] {
  return groups
    .map((group, at) => (at === 0 ? { ...group, days: inWeek([...group.days, ...groups[index].days]) } : group))
    .filter((_, at) => at !== index)
}

/** "Monday to Wednesday and Friday". Only three days or more in a row become a "to". */
export function daysText(days: WeekDay[]): string {
  if (days.length === WEEK_DAYS.length) return "Every day"
  const runs: WeekDay[][] = []
  for (const day of inWeek(days)) {
    const run = runs.at(-1)
    if (run && WEEK_DAYS.indexOf(run.at(-1)!) === WEEK_DAYS.indexOf(day) - 1) run.push(day)
    else runs.push([day])
  }
  const parts = runs.flatMap((run) =>
    run.length > 2 ? [`${DAY_LABELS[run[0]]} to ${DAY_LABELS[run.at(-1)!]}`] : run.map((day) => DAY_LABELS[day])
  )
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? "")
}

const HOUR = 60
const LUNCH = { open: "12:00", close: "13:00" }

/** The day with an hour off in it: lunch, or else its middle. Null when it is too short. */
export function splitForBreak({ open, close }: TimeWindowDto): TimeWindowDto[] | null {
  if (!open || !close || minutes(close) - minutes(open) < 2 * HOUR) return null
  if (open < LUNCH.open && close > LUNCH.close) return [{ open, close: LUNCH.open }, { open: LUNCH.close, close }]
  const start = Math.round(((minutes(open) + minutes(close)) / 2 - HOUR / 2) / 30) * 30
  return [{ open, close: clock(start) }, { open: clock(start + HOUR), close }]
}

/** Opens the first group on these days. A day with hours of its own in another group keeps them. */
export function pickDays(groups: DayGroup[], days: WeekDay[]): DayGroup[] {
  const others = groups.slice(1).flatMap((group) => group.days)
  return groups.map((group, at) => (at === 0 ? { ...group, days: days.filter((day) => !others.includes(day)) } : group))
}

/** The last minute the API takes, for a room open until midnight. */
export const LAST_TIME = "23:59"

/** The day with another opening time. A break before it goes, and it always closes later than it opens. */
export function openAt(windows: TimeWindowDto[], open: string): TimeWindowDto[] {
  const close = windows[windows.length - 1].close
  if (open >= close) return [{ open, close: minutes(open) + HOUR < 24 * HOUR ? clock(minutes(open) + HOUR) : LAST_TIME }]
  if (open < windows[0].close) return [{ ...windows[0], open }, ...windows.slice(1)]
  const later = windows.filter((window) => window.close > open)
  return [{ ...later[0], open }, ...later.slice(1)]
}

/** The day with another closing time, later than it opens. A break after it goes. */
export function closeAt(windows: TimeWindowDto[], close: string): TimeWindowDto[] {
  const earlier = windows.filter((window, index) => index === 0 || window.open < close)
  return [...earlier.slice(0, -1), { ...earlier[earlier.length - 1], close }]
}

/** Break `index` lies between two windows. */
export function moveBreak(windows: TimeWindowDto[], index: number, { from, to }: { from?: string; to?: string }): TimeWindowDto[] {
  return windows.map((window, at) =>
    at === index && from ? { ...window, close: from } : at === index + 1 && to ? { ...window, open: to } : window
  )
}

export function removeBreak(windows: TimeWindowDto[], index: number): TimeWindowDto[] {
  return [...windows.slice(0, index), { open: windows[index].open, close: windows[index + 1].close }, ...windows.slice(index + 2)]
}
