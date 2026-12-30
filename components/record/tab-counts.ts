import type { InvoiceTab } from "@/app/billing/invoices/invoice-status"
import type { CompanyDetailsDto, MemberDetailsDto } from "@/lib/service/HsService"

type Customer = Pick<MemberDetailsDto, "memberships" | "bookings" | "credits" | "charges" | "invoices"> &
  Partial<Pick<MemberDetailsDto, "checkins" | "dayPasses"> & Pick<CompanyDetailsDto, "members">>

/** How many rows each tab of a member or a company lists. */
export function tabCounts({ members, memberships, dayPasses, bookings, checkins, credits, charges, invoices }: Customer) {
  return {
    members: members?.total,
    memberships: memberships.total,
    passes: dayPasses?.total,
    bookings: bookings.total,
    checkins: checkins?.total,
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
