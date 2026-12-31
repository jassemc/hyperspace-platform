import type { ChargeDto } from "@/lib/service/HsService"

const ON_RECEIPT = "Refund, goes on a receipt"

/** Where a line that takes something back has to go, for the list of charges. Null for every other line. */
export function refundTag({ reversesKind }: Pick<ChargeDto, "reversesKind">): string | null {
  if (!reversesKind) return null
  return reversesKind === "ticket" ? ON_RECEIPT : "Refund, goes on a credit note"
}

/** The document the ticked refunds need. Null when they need none, or cannot go on one together. */
export function neededDocument(ticked: Pick<ChargeDto, "reversesKind">[]): "ticket" | "invoice" | null {
  const kinds = new Set(ticked.flatMap(({ reversesKind }) => reversesKind ?? []))
  return kinds.size === 1 ? [...kinds][0] : null
}

/** The API's refusals for refunds on the wrong document, with the words the list marks them with. */
export const REFUND_PROBLEMS: Record<string, string> = {
  refund_not_from_ticket:
    "A receipt only gives back what was paid on a receipt. Untick the refunds marked for a credit note and bill them on their own.",
  refund_document_mismatch:
    "The refunds ticked here cannot go on one document: some are marked for a receipt, some for a credit note. Tick only one kind. The list is up to date again.",
  refund_lines_incomplete: `What a cancelled booking gives back goes on one receipt. Tick every line of that booking marked "${ON_RECEIPT}". If one is missing from the list, it is on a draft invoice: discard that draft first.`,
}
