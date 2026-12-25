import type { InvoiceDto } from "@/lib/service/HsService"

const EXPIRING_WITHIN_DAYS = 30

/**
 * What is still to collect on issued invoices. Credit notes are negative
 * invoices, so they lower the figure, as on the member and company pages.
 */
export function outstandingOf(invoices: Pick<InvoiceDto, "totalTtc" | "paid">[]): number {
  const sum = invoices.reduce((total, invoice) => total + invoice.totalTtc - invoice.paid, 0)
  return Math.round(sum * 1000) / 1000
}

/** The last day, in the location's own calendar, that counts as expiring soon. */
export function expiringBefore(timeZone: string, now: Date = new Date()): string {
  const date = new Date(new Intl.DateTimeFormat("en-CA", { timeZone }).format(now))
  date.setUTCDate(date.getUTCDate() + EXPIRING_WITHIN_DAYS)
  return date.toISOString().slice(0, 10)
}
