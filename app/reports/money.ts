import { formatHt } from "@/lib/format"

/** The charges no plan stands behind; every other bucket is the name of a plan. */
const CHARGE_SOURCES = new Map([
  ["booking", "Room bookings"],
  ["store", "Store sales"],
  ["one_off", "One-off charges"],
  ["setup_fee", "Setup fees"],
])

export const sourceName = (bucket: string): string => CHARGE_SOURCES.get(bucket) ?? bucket

/** A part of a total as a whole percentage, a dash when there is no total. */
export function shareText(part: number, total: number): string {
  return total > 0 ? `${Math.round((Math.max(part, 0) / total) * 100)}%` : "–"
}

/** What is below zero counts as nothing, so more given back than charged never reads as over 100%. */
export function recurringShare(recurringHt: number, oneOffHt: number): string {
  return shareText(recurringHt, Math.max(recurringHt, 0) + Math.max(oneOffHt, 0))
}

export const counted = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

export const recurringNow = (amountHt: number, memberships: number): string =>
  `Recurring income now: ${formatHt(amountHt)} a month, from ${counted(memberships, "membership")}`

export function paidAfter(averageDays: number | null, invoices: number): string {
  if (averageDays === null) return "No invoice was fully paid in the last six months."
  return `Paid after ${counted(Math.round(averageDays), "day")} on average (${counted(invoices, "invoice")})`
}
