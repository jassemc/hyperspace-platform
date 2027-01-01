import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { refreshPages } from "@/lib/refresh-pages"

/** Whether it may be saved all the same: then the money on Today may have changed too. */
export function unsureAfter(error: unknown): boolean {
  const unsure = mayBeSaved(error)
  if (unsure) refreshPages()
  return unsure
}
