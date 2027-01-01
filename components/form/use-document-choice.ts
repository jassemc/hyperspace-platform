"use client"

import { useState } from "react"
import type { Customer } from "./customer-picker"
import { answersFor, currentDocument, documentsFor, methodFor, startAnswers, withMethod, type SaleDocument } from "./document"

/**
 * The document of a form and how it is paid, starting again when the payer
 * changes. Spread `choice` on `DocumentChoice`.
 */
export function useDocumentChoice({
  payer,
  total,
  later = false,
  disabled = [],
  unpaidAllowed = false,
  startsOn = null,
}: {
  /** Who pays, not who uses it. */
  payer: Pick<Customer, "id"> | null
  /** Zero when it is free, which a sale knows from its price before VAT. Without the timbre. Null while nothing is chosen that has a price. */
  total: number | null
  /** The form can leave the billing for another day. */
  later?: boolean
  /** Shown, but the lines cannot go on it. */
  disabled?: SaleDocument[]
  /** An invoice can stay open. */
  unpaidAllowed?: boolean
  /** The document until staff choose another, where it can be made. */
  startsOn?: SaleDocument | null
}) {
  const [kept, setAnswers] = useState(() => startAnswers(payer?.id))
  const answers = answersFor(kept, payer?.id)
  if (answers !== kept) setAnswers(answers)

  const offered = documentsFor({ total, later })
  const fitting = offered.filter((document) => !disabled.includes(document))
  const document = currentDocument(answers.picked ?? startsOn, fitting.length > 0 ? fitting : offered)

  // An invoice over nothing takes no money, so nothing is asked about it.
  const free = total !== null && Math.round(total * 1000) === 0

  return {
    document,
    /** There is nothing to pay. */
    free,
    paidBy: free ? null : methodFor(answers.method, document, unpaidAllowed),
    choice: {
      offered,
      disabled,
      unpaidAllowed,
      payTicketOnly: free,
      value: document,
      onChange: (picked: SaleDocument) => setAnswers({ ...answers, picked }),
      method: answers.method,
      onMethodChange: (method: typeof answers.method) => setAnswers(withMethod(answers, method)),
      reference: answers.reference,
      onReferenceChange: (reference: string) => setAnswers({ ...answers, reference }),
    },
  }
}
