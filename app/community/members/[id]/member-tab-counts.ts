import type { InvoiceTab } from "@/app/billing/invoices/invoice-status"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import type { MemberTab } from "./member-route"

export type MemberTabCounts = Partial<Record<MemberTab, number>>

/** How many rows each tab lists. */
export function memberTabCounts({
  memberships,
  bookings,
  checkins,
  credits,
  charges,
  invoices,
}: MemberDetailsDto): MemberTabCounts {
  return {
    memberships: memberships.total,
    bookings: bookings.total,
    checkins: checkins.total,
    credits: credits.total,
    charges: charges.total,
    invoices: invoices.total,
  }
}

/** How many invoices each status button lists. */
export function invoiceCounts({ byStatus, overdue }: MemberDetailsDto["invoices"]): Partial<Record<InvoiceTab, number>> {
  const counts = new Map(byStatus?.map(({ status, count }) => [status, count]))
  return byStatus
    ? {
        draft: counts.get("draft") ?? 0,
        sent: counts.get("sent") ?? 0,
        overdue,
        paid: counts.get("paid") ?? 0,
        void: counts.get("void") ?? 0,
      }
    : {}
}
