import type { IncomeMonthDto, LateInvoicesDto, ReceivedMonthDto } from "@/lib/service/HsService"
import { addUp } from "./add-up"
import { counted, shareText } from "./figures-text"

export const LATE_INVOICES_HREF = "/billing/invoices?status=overdue"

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

/** Null when no invoice was fully paid. */
export const paidAfter = (averageDays: number | null): string | null =>
  averageDays === null ? null : `${counted(Math.round(averageDays), "day")} on average`

/** Less refunds, so it can be below zero. */
export const sumReceived = (months: Pick<ReceivedMonthDto, "receivedTtc">[]): number =>
  addUp(months.map(({ receivedTtc }) => receivedTtc))

export function sumIncome(months: Pick<IncomeMonthDto, "recurringHt" | "oneOffHt">[]) {
  const recurringHt = addUp(months.map((month) => month.recurringHt))
  const oneOffHt = addUp(months.map((month) => month.oneOffHt))
  return { recurringHt, oneOffHt, totalHt: addUp([recurringHt, oneOffHt]) }
}

export const sumLate = (late: Pick<LateInvoicesDto, "count" | "owedTtc">[]) => ({
  count: addUp(late.map(({ count }) => count)),
  owedTtc: addUp(late.map(({ owedTtc }) => owedTtc)),
})
