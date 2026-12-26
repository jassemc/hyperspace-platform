import type { InvoiceDto } from "@/lib/service/HsService"

/** What a customer still owes on one invoice. A credit note is a negative invoice: nothing to pay. */
export function leftToPay({ totalTtc, paid }: Pick<InvoiceDto, "totalTtc" | "paid">): number {
  return Math.max(0, Math.round((totalTtc - paid) * 1000) / 1000)
}
