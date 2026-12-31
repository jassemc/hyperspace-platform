import { monthRange, periodQuery, periodText } from "@/app/billing/expenses/expense-values"
import { PAYMENT_METHODS } from "@/app/billing/invoices/payment-methods"
import type { DateRange } from "@/app/reports/report-range"
import { isDay } from "@/app/billing/withholdings/period"
import type { PaymentKind, PaymentListItemDto, PaymentRecorderDto, PaymentTotalsDto } from "@/lib/service/HsService"

/** Money that came in, and money given back. */
export const PAYMENT_KINDS: { value: PaymentKind; label: string }[] = [
  { value: "payment", label: "Payments" },
  { value: "refund", label: "Refunds" },
]

type PeriodParams = { month?: string; from?: string; to?: string }

const isToday = ({ from, to }: DateRange, today: string) => from === today && to === today

/** The days in the address: a first and a last one, or a month. Today when there are none: the desk closes the day's cash. */
export function paymentPeriodOf({ month, from, to }: PeriodParams, today: string): DateRange {
  if (isDay(from) && isDay(to) && from <= to) return { from, to }
  return month ? monthRange(month, today) : { from: today, to: today }
}

/** What the address says for these days. Nothing for today, so a saved link always opens the day it is. */
export function paymentPeriodQuery(range: DateRange, today: string): PeriodParams {
  if (isToday(range, today)) return {}
  const query = periodQuery(range, today)
  // The expenses say nothing for this month. Here that would mean today.
  return Object.keys(query).length === 0 ? { month: today.slice(0, 7) } : query
}

/** The days by name, and as they read in a sentence: "Today" and "today", "November 2026" and "in November 2026". */
export function paymentPeriodText(range: DateRange, today: string): { name: string; when: string } {
  if (isToday(range, today)) return { name: "Today", when: "today" }
  const name = periodText(range, today)
  if (range.from === range.to) return { name, when: `on ${name}` }
  return { name, when: name.includes(" to ") ? `from ${name}` : `in ${name}` }
}

/** The payments of one document. The list shows today unless told, so this names the days they can be on: tax withheld can be dated before the invoice. */
export const documentPaymentsPath = (number: string, createdAt: string, today: string): string =>
  `/billing/payments?${new URLSearchParams({ name: number, from: `${Number(createdAt.slice(0, 4)) - 1}-01-01`, to: today })}`

/** Money given back counts against the money that came in. */
export const signedAmount = ({ kind, amount }: Pick<PaymentListItemDto, "kind" | "amount">): number =>
  kind === "refund" ? -amount : amount

/** Who recorded it, by the part of their email before the @. Null when nobody is known. */
export const recorderName = (recorder: PaymentRecorderDto | null): string | null => recorder?.email?.split("@")[0] || null

export interface TotalFigures {
  /** What came in, refunds taken off, tax withheld left out. */
  received: number
  /** Each way money moved, refunds made that way taken off. */
  methods: { label: string; amount: number }[]
  refunded: number | null
  withheld: number | null
}

/** The totals the API sends an admin, as the figures to show: nothing that is zero. */
export function totalFigures(totals: PaymentTotalsDto): TotalFigures {
  return {
    received: totals.received,
    methods: PAYMENT_METHODS.flatMap(({ value, label }) =>
      value === "withholding" || totals[value] === 0 ? [] : [{ label, amount: totals[value] }],
    ),
    refunded: totals.refunded || null,
    withheld: totals.withholding || null,
  }
}
