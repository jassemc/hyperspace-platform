"use client"

import { useState } from "react"
import { PAYMENT_METHODS, REFERENCE_LENGTH, REFUND_METHODS, referenceField } from "@/app/billing/invoices/payment-methods"
import { DayField, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import { businessToday } from "@/lib/format"
import type { PaymentListItemDto, PaymentMethod } from "@/lib/service/HsService"
import { updatePaymentAction } from "./actions"
import { changedFields, CORRECTION_PROBLEMS, startCorrection } from "./payment-correction"

/** Render it only while it is open, so it always starts from what is recorded now. */
export function CorrectPaymentDialog({
  payment,
  timeZone,
  onClose,
}: Readonly<{ payment: PaymentListItemDto; timeZone: string; onClose: () => void }>) {
  const refund = payment.kind === "refund"
  const [start] = useState(() => startCorrection(payment, timeZone))
  const [fields, setFields] = useState(start)
  const { amount, method, reference, day } = fields
  const withholding = method === "withholding"
  const changes = changedFields(start, fields)
  const { save, pending, error } = useFormSave<ActionState>({
    action: () => updatePaymentAction(payment.id, changes),
    done: refund ? "Refund corrected" : "Payment corrected",
    problems: CORRECTION_PROBLEMS,
    fallback: "The correction could not be saved.",
    onClose,
  })

  const chooseMethod = (next: PaymentMethod) =>
    // A transfer's reference never becomes a certificate number, or the other way round.
    setFields({ ...fields, method: next, reference: referenceField(next).label === referenceField(method).label ? reference : "" })

  const missing = () => {
    if (amount.trim() === "" || !(Number(amount) > 0)) return "Type an amount above 0."
    if (withholding && !reference.trim()) return "Type the certificate number."
    if (!day) return "Choose the date."
    return Object.keys(changes).length === 0 ? "Nothing is changed yet." : null
  }

  return (
    <FormDialog
      small
      title={refund ? "Correct a refund" : "Correct a payment"}
      description={`On ${payment.invoice.number}, from ${payment.customer.name}. The ${refund ? "credit note" : "invoice"} keeps a note of what it was.`}
      // The answer decides what happens next, so it cannot be closed before.
      onClose={() => !pending && onClose()}
      onSubmit={save}
      aside={<SaveBlock label="Save correction" pending={pending} missing={missing()} error={error} />}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="amount"
          label="Amount, in TND"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.001"
          value={amount}
          onChange={(event) => setFields({ ...fields, amount: event.target.value })}
        />
        <SelectField name="method" label={refund ? "Given back by" : "Paid by"} value={method} onChange={(event) => chooseMethod(event.target.value as PaymentMethod)}>
          {(refund ? REFUND_METHODS : PAYMENT_METHODS).map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SelectField>
      </div>
      <TextField
        name="reference"
        {...referenceField(method)}
        value={reference}
        maxLength={REFERENCE_LENGTH}
        onChange={(event) => setFields({ ...fields, reference: event.target.value })}
      />
      <DayField
        label={withholding ? "Date on the certificate" : refund ? "Date given back" : "Date paid"}
        name="day"
        value={day}
        onChange={(next) => setFields({ ...fields, day: next })}
        max={businessToday()}
      />
    </FormDialog>
  )
}
