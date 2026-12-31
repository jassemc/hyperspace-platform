"use client"

import { REFERENCE_LENGTH } from "@/app/billing/invoices/payment-methods"
import { DESK_METHODS, methodFor, type DeskMethod, type SaleDocument } from "./document"
import { Choices, SelectField, TextField, type Choice } from "./fields"

const DOCUMENTS: Record<SaleDocument, Choice<SaleDocument>> = {
  later: { value: "later", label: "Later" },
  invoice: { value: "invoice", label: "Invoice" },
  ticket: { value: "ticket", label: "Receipt" },
}

/** Why a document is greyed out. */
function refundsElsewhere(document: SaleDocument, disabled: SaleDocument[]): string {
  if (disabled.length > 1) return "Not possible: the ticked refunds go on different documents"
  return `Not possible: the ticked refunds go on a ${document === "ticket" ? "credit note" : "receipt"}`
}

/**
 * Invoice or ticket, and how it is paid. Posts `document`, `method` and
 * `reference`. `value` has to be one of `offered`: `currentDocument` sees to it.
 */
export function DocumentChoice({
  offered,
  value,
  onChange,
  method,
  onMethodChange,
  reference,
  onReferenceChange,
  unpaidAllowed = false,
  payTicketOnly = false,
  disabled = [],
  refund = false,
}: Readonly<{
  offered: SaleDocument[]
  value: SaleDocument
  onChange: (document: SaleDocument) => void
  method: DeskMethod
  onMethodChange: (method: DeskMethod) => void
  reference: string
  onReferenceChange: (reference: string) => void
  /** An invoice can stay open. */
  unpaidAllowed?: boolean
  /** The form records no payment for an invoice, so it does not ask for one. */
  payTicketOnly?: boolean
  /** Offered, but the refund lines have to go on the other one. */
  disabled?: SaleDocument[]
  /** The total is below zero: money goes back. */
  refund?: boolean
}>) {
  const paidBy = methodFor(method, value, unpaidAllowed)
  const asksPayment = value === "ticket" || (value === "invoice" && !payTicketOnly)
  const wholeAmount = refund ? "The whole amount is given back now." : "The whole amount, now."

  return (
    <>
      {offered.length > 1 ? (
        <Choices
          label="Document"
          name="document"
          value={value}
          onChange={onChange}
          options={offered.map((document) =>
            disabled.includes(document) ? { ...DOCUMENTS[document], disabled: true, detail: refundsElsewhere(document, disabled) } : DOCUMENTS[document]
          )}
          className={offered.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}
        />
      ) : (
        <input type="hidden" name="document" value={value} />
      )}

      {asksPayment && (
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            name="method"
            label={refund ? "Given back by" : "Paid by"}
            value={paidBy}
            onChange={(event) => onMethodChange(event.target.value as DeskMethod)}
            hint={paidBy ? wholeAmount : "The invoice stays open."}
          >
            {DESK_METHODS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
            {value === "invoice" && unpaidAllowed && <option value="">Not paid yet</option>}
          </SelectField>
          {paidBy !== "" && paidBy !== "cash" && (
            <TextField
              name="reference"
              label="Reference"
              hint="The number of the transfer, check or card slip."
              value={reference}
              maxLength={REFERENCE_LENGTH}
              onChange={(event) => onReferenceChange(event.target.value)}
            />
          )}
        </div>
      )}
    </>
  )
}
