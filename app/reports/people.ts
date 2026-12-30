import { counted, shareText } from "./money"

/** "+3", "0" or "−2", with a real minus sign. */
export function net(started: number, ended: number): string {
  const change = started - ended
  if (change === 0) return "0"
  return change > 0 ? `+${change}` : `−${-change}`
}

export const wonShare = (won: number, arrived: number): string => shareText(won, arrived)

/** Rounded before the unit is chosen, so it never reads "60 minutes" or "24 hours". */
export function duration(hours: number | null): string {
  if (hours === null) return "–"
  const minutes = Math.round(hours * 60)
  if (minutes < 60) return counted(minutes, "minute")
  const wholeHours = Math.round(hours)
  return wholeHours < 24 ? counted(wholeHours, "hour") : counted(Math.round(hours / 24), "day")
}

const opportunities = (count: number) => counted(count, "opportunity", "opportunities")

export function firstContactAfter(hours: number | null, contacted: number): string {
  if (hours === null) return "No opportunity has been answered since this was added."
  return `First contact after ${duration(hours)} on average (${opportunities(contacted)}, counted since this was added)`
}

export function wonAfter(days: number | null, won: number): string {
  if (days === null) return "No opportunity of the last six months has been won."
  return `Won after ${duration(days * 24)} on average (${opportunities(won)})`
}
