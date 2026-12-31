"use client"

import { useState } from "react"
import type { Customer } from "./customer-picker"
import { answersFor, currentDocument, documentsFor, methodFor, startAnswers, withMethod, type SaleDocument } from "./document"
import { useIsStudent } from "./use-is-student"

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
}: {
  /** Who pays, not who uses it. */
  payer: Pick<Customer, "id" | "kind" | "person"> | null
  /** With VAT and without the timbre. Null while nothing is chosen that has a price. */
  total: number | null
  /** The form can leave the billing for another day. */
  later?: boolean
  /** Shown, but the lines cannot go on it. */
  disabled?: SaleDocument[]
  /** An invoice can stay open. */
  unpaidAllowed?: boolean
}) {
  const [kept, setAnswers] = useState(() => startAnswers(payer?.id))
  const answers = answersFor(kept, payer?.id)
  if (answers !== kept) setAnswers(answers)

  const knownStudent = useIsStudent(payer?.kind === "member" ? payer.id : undefined)
  // Someone added in the form is not on record yet; the form asks what they do.
  const student = knownStudent || payer?.person?.segment === "student"
  const offered = documentsFor({ customer: payer && (payer.kind === "company" ? "company" : "person"), total: total ?? 0, later })
  const fitting = offered.filter((document) => !disabled.includes(document))
  const document = currentDocument(answers.picked, fitting.length > 0 ? fitting : offered, student)

  // An invoice over nothing takes no money, so nothing is asked about it.
  const free = total !== null && Math.round(total * 1000) === 0

  return {
    document,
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
