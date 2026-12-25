import type { InvoiceDto } from "@/lib/service/HsService"

/**
 * What is still to collect on issued invoices. Credit notes are negative
 * invoices, so they lower the figure, as on the member and company pages.
 */
export function outstandingOf(invoices: Pick<InvoiceDto, "totalTtc" | "paid">[]): number {
  const sum = invoices.reduce((total, invoice) => total + invoice.totalTtc - invoice.paid, 0)
  return Math.round(sum * 1000) / 1000
}
