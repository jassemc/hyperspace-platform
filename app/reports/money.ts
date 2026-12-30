import { formatHt } from "@/lib/format"
import { counted, shareText } from "./figures-text"

/** The charges no plan stands behind; every other bucket is the name of a plan. */
const CHARGE_SOURCES = new Map([
  ["booking", "Room bookings"],
  ["store", "Store sales"],
  ["one_off", "One-off charges"],
  ["setup_fee", "Setup fees"],
])

export const sourceName = (bucket: string): string => CHARGE_SOURCES.get(bucket) ?? bucket

/** What is below zero counts as nothing, so more given back than charged never reads as over 100%. */
export function recurringShare(recurringHt: number, oneOffHt: number): string {
  return shareText(recurringHt, Math.max(recurringHt, 0) + Math.max(oneOffHt, 0))
}

export const recurringNow = (amountHt: number, memberships: number): string =>
  `Recurring income now: ${formatHt(amountHt)} a month, from ${counted(memberships, "membership")}`

export function paidAfter(averageDays: number | null, invoices: number): string {
  if (averageDays === null) return "No invoice was fully paid in the last six months."
  return `Paid after ${counted(Math.round(averageDays), "day")} on average (${counted(invoices, "invoice")} paid in the last six months)`
}
