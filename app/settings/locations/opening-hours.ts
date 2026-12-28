import type { ClosedDayDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { DAY_LABELS, WEEK_DAYS } from "./location-meta"

export interface ClosedDayRow {
  from: string
  to: string
  description: string
  yearly: boolean
}

function parse(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch {
    return undefined
  }
}

/** The open days only. `{}` is closed all week; undefined could not be read. */
export function readHours(json: string): WeeklyOpeningHoursDto | undefined {
  const hours = parse(json) as WeeklyOpeningHoursDto | undefined
  if (typeof hours !== "object" || hours === null) return undefined
  return Object.fromEntries(WEEK_DAYS.flatMap((day) => (hours[day]?.length ? [[day, hours[day]]] : [])))
}

/** Why these hours cannot be used, or null. Half-filled times are left to the fields. */
export function hoursProblem(hours: WeeklyOpeningHoursDto): string | null {
  for (const day of WEEK_DAYS) {
    const windows = (hours[day] ?? []).filter(({ open, close }) => open && close).sort((a, b) => a.open.localeCompare(b.open))
    if (windows.some(({ open, close }) => close <= open)) return `${DAY_LABELS[day]} closes before it opens.`
    if (windows.some(({ open }, index) => index > 0 && open < windows[index - 1].close)) return `The times on ${DAY_LABELS[day]} overlap.`
  }
  return null
}

/** Rows without a first day are dropped; without a last day they are one day long. */
export function readClosedDays(json: string): ClosedDayDto[] | undefined {
  const rows = parse(json)
  if (!Array.isArray(rows)) return undefined
  return (rows as ClosedDayRow[])
    .filter(({ from }) => from)
    .map(({ from, to, description, yearly }) => ({
      from,
      to: to || from,
      description: description.trim() || "Closed",
      ...(yearly ? { occurrence: "yearly" as const } : {}),
    }))
}

/** Why these days off cannot be saved, or null. */
export function closedDaysProblem(rows: ClosedDayRow[]): string | null {
  const open = rows.find(({ from }) => !from)
  return open ? `Choose the dates of ${open.description.trim() || "the new day off"}, or remove it.` : null
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

/** "20 March" when it is every year, "11 to 13 January 2027" when it is once. */
export function closedDaysText({ from, to, yearly }: Pick<ClosedDayRow, "from" | "to" | "yearly">): string {
  const last = to || from
  const day = (date: string) => String(Number(date.slice(8, 10)))
  const month = (date: string) => MONTHS[Number(date.slice(5, 7)) - 1]
  const year = (date: string) => (yearly ? "" : ` ${date.slice(0, 4)}`)
  const end = `${day(last)} ${month(last)}${year(last)}`
  if (from === last) return end
  if (from.slice(0, 7) === last.slice(0, 7)) return `${day(from)} to ${end}`
  return `${day(from)} ${month(from)}${year(from) === year(last) ? "" : year(from)} to ${end}`
}

/** Through the year from January on, then what is only once. */
export function closedDaysInOrder(rows: ClosedDayRow[]): ClosedDayRow[] {
  const place = ({ from, yearly }: ClosedDayRow) => (yearly ? `0${from.slice(5)}` : `1${from}`)
  return rows.toSorted((a, b) => place(a).localeCompare(place(b)))
}
