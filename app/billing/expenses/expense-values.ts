import { monthsIn, wholeMonths, type DateRange } from "@/app/reports/report-range"
import { PAYMENT_METHODS } from "@/app/billing/invoices/payment-methods"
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
export function monthRange(month: string | undefined, today: string): DateRange & { month: string } {
  const current = today.slice(0, 7)
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month >= current) {
    return { from: `${current}-01`, to: today, month: current }
  }
  const [year, number] = month.split("-").map(Number)
  return { from: `${month}-01`, to: new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10), month }
}

/** The months to choose from, newest first: the last two years, and the one that is open. */
export function monthOptions(open: string, today: string): string[] {
  const months = monthsIn(wholeMonths(today, 24)).reverse()
  return months.includes(open) ? months : [...months, open]
}
