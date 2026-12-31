import { revalidatePath, revalidateTag } from "next/cache"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"

/** The money on Today. */
export function refreshMoney() {
  revalidateTag(STATS_CACHE_TAGS.payments)
  revalidateTag(STATS_CACHE_TAGS.invoices)
  revalidateTag(STATS_CACHE_TAGS.charges)
}

/** Everything that shows an invoice, a ticket or what is paid on them. */
export function refreshBilling() {
  for (const path of ["/today", "/reports", "/billing/invoices", "/billing/tickets", "/billing/payments", "/billing/charges", "/booking/bookings"]) {
    revalidatePath(path)
  }
  revalidatePath("/billing/invoices/[id]", "page")
  // Whether a pass is paid, and the deposit a membership holds, follow the invoice.
  revalidatePath("/community/passes")
  revalidatePath("/community/memberships/[id]", "page")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
  refreshMoney()
}

/** The billing pages, and the lists of what was sold and to whom. */
export function refreshSale() {
  refreshBilling()
  for (const path of ["/booking/checkins", "/community/memberships", "/community/members", "/community/opportunities"]) {
    revalidatePath(path)
  }
  for (const tag of [STATS_CACHE_TAGS.memberships, STATS_CACHE_TAGS.members, STATS_CACHE_TAGS.opportunities]) revalidateTag(tag)
}

/** Whether it may be saved all the same: then the money on Today may have changed too. */
export function unsureAfter(error: unknown): boolean {
  const unsure = mayBeSaved(error)
  if (unsure) refreshMoney()
  return unsure
}
