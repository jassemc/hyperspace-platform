/** What a day and time has to be within, as `YYYY-MM-DDTHH:mm`. */
export interface Limits {
  /** Later than this. */
  after?: string
  /** Not later than this. */
  until?: string
}

/** The times of a day, `minutes` apart. */
export function everyMinutes(minutes: number): string[] {
  return Array.from({ length: (24 * 60) / minutes }, (_, index) => {
    const at = index * minutes
    return `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`
  })
}

const allowed = (day: string, time: string, { after, until }: Limits) => {
  const at = `${day}T${time}`
  return (!after || at > after) && (!until || at <= until)
}

/** The times on offer for `day`; all of them until one is chosen. */
export function allowedTimes(times: string[], day: string, limits: Limits = {}): string[] {
  // A limit only cuts its own day: on a day that is out, no time would be left to correct it with.
  const own: Limits = {
    after: limits.after?.startsWith(day) ? limits.after : undefined,
    until: limits.until?.startsWith(day) ? limits.until : undefined,
  }
  return day ? times.filter((time) => allowed(day, time, own)) : times
}

/**
 * The time a newly chosen day gets: the one already there if the day can have
 * it, else 09:00 or the nearest to it. Empty when the day has none left, which
 * is better than one that cannot be saved.
 */
export function timeOn(times: string[], day: string, time: string, limits: Limits = {}): string {
  if (time && allowed(day, time, limits)) return time
  const offered = allowedTimes(times, day, limits)
  if (limits.after?.startsWith(day)) return offered[0] ?? ""
  return offered.includes("09:00") ? "09:00" : (offered.at(-1) ?? "")
}
