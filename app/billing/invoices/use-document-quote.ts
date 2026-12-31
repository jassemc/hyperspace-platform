"use client"

import { useQuote } from "@/app/community/memberships/use-quote"
import type { ChargeDto, DocumentQuoteDto, InvoiceKind } from "@/lib/service/HsService"
import { quoteDocumentAction } from "./actions"

/** What a document for these charges would come to, as the server says; null with nothing ticked. */
export function useDocumentQuote(charges: Pick<ChargeDto, "id" | "amountHt" | "vatRate">[], kind: InvoiceKind) {
  const chargeIds = charges.map(({ id }) => id)
  // With the prices, since a charge can be changed while the form is open.
  const key = charges.length > 0 ? JSON.stringify([charges.map(({ id, amountHt, vatRate }) => [id, amountHt, vatRate]), kind]) : null
  return useQuote<DocumentQuoteDto>(key, () => quoteDocumentAction({ chargeIds, kind }))
}
