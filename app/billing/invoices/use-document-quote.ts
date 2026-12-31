"use client"

import { useQuote } from "@/app/community/memberships/use-quote"
import type { DocumentQuoteDto, InvoiceKind } from "@/lib/service/HsService"
import { quoteDocumentAction } from "./actions"

/** What a document for these charges would come to, as the server says; null with nothing ticked. */
export function useDocumentQuote(chargeIds: string[], kind: InvoiceKind) {
  const key = chargeIds.length > 0 ? JSON.stringify([chargeIds.toSorted(), kind]) : null
  return useQuote<DocumentQuoteDto>(key, () => quoteDocumentAction({ chargeIds, kind }))
}
