import { monthYear, type DateRange } from "@/app/reports/report-range"
import { PAYMENT_METHODS } from "@/app/billing/invoices/payment-methods"
import { isDay } from "@/app/billing/withholdings/period"
import { rangeText } from "@/components/pickers/range-filter"
import type { ExpenseMethod } from "@/lib/service/HsService"

/** How an expense can be paid. Tax a client withheld is never one of the ways. */
export const EXPENSE_METHODS = PAYMENT_METHODS.filter(
  (method): method is { value: ExpenseMethod; label: string } => method.value !== "withholding",
)

/** An amount as it is on a receipt, with a point or a comma for the millimes. Null when it is not one above zero. */
export function parseAmount(typed: string): number | null {
  const digits = typed.replace(/\s/g, "")
  if (!/^\d+([.,]\d{1,3})?$/.test(digits)) return null
  return Number(digits.replace(",", ".")) || null
}

/** The days of a `YYYY-MM` month. This month, up to today, when there is none or it makes no sense. */
export function monthRange(month: string | undefined, today: string): DateRange {
  const current = today.slice(0, 7)
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month >= current) {
    return { from: `${current}-01`, to: today }
  }
  const [year, number] = month.split("-").map(Number)
  return { from: `${month}-01`, to: new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10) }
}

/** The month before a day's, as `YYYY-MM`. */
export function monthBefore(day: string): string {
  const [year, month] = day.split("-").map(Number)
  return new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7)
}

type PeriodParams = { month?: string; from?: string; to?: string }

/** The days in the address: a first and a last one, or a month. This month when they make no sense. */
export function periodOf({ month, from, to }: PeriodParams, today: string): DateRange {
  return isDay(from) && isDay(to) && from <= to ? { from, to } : monthRange(month, today)
}

/** The month these days are the whole of, or the whole of so far. */
function wholeMonth({ from, to }: DateRange, today: string): string | null {
  const month = from.slice(0, 7)
  const whole = monthRange(month, today)
  return whole.from === from && whole.to === to ? month : null
}

/** What the address says for these days. Nothing for this month, so a saved link always opens the month it is. */
export function periodQuery(range: DateRange, today: string): PeriodParams {
  const month = wholeMonth(range, today)
  if (!month) return { from: range.from, to: range.to }
  return today.startsWith(month) ? {} : { month }
}

/** "December 2026", or "1 Oct to 29 Dec 2026". */
export function periodText(range: DateRange, today: string): string {
  const month = wholeMonth(range, today)
  if (month) return monthYear(month)
  const year = range.to.slice(0, 4)
  const text = rangeText(range)
  return range.from.startsWith(year) ? text.replace(` ${year} to `, " to ") : text
}
