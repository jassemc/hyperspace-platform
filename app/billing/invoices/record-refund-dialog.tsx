"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { DayField, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { businessToday, formatSum } from "@/lib/format"
import { recordRefundAction } from "./actions"
import { REFUND_PROBLEMS, refundAmountProblem, refundPaidAt } from "./credit-note"
import { REFERENCE_LENGTH, REFUND_METHODS, referenceField, type RefundMethod } from "./payment-methods"

export interface CreditNoteToRefund {
  id: string
  /** Its number, or what to call it without one. */
  label: string
  /** What is still to give back. */
  owed: number
}

/** Render it only while it is open, so it always starts from what is still owed back. */
export function RecordRefundDialog({
  creditNote,
  onClose,
}: Readonly<{ creditNote: CreditNoteToRefund; onClose: () => void }>) {
  const router = useRouter()
  const today = businessToday()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [amount, setAmount] = useState(String(creditNote.owed))
  const [method, setMethod] = useState<RefundMethod>("cash")
  const [reference, setReference] = useState("")
  const [day, setDay] = useState(today)

  /** Closed, so nobody records it a second time without looking. Nothing was saved for sure, so the page is read again. */
  const unsure = () => {
    toast.error(`Could not confirm the refund on ${creditNote.label}. Check the credit note before you try again.`, {
      duration: 15_000,
    })
    onClose()
    router.refresh()
  }

  const submit = async () => {
    setPending(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.set("id", creditNote.id)
      formData.set("amount", amount)
      formData.set("method", method)
      if (reference) formData.set("reference", reference)
      const paidAt = refundPaidAt(day, today)
      if (paidAt) formData.set("paidAt", paidAt)

      const result = await recordRefundAction({}, formData)
      if (result.success) {
        toast.success(
          result.settled ? `${creditNote.label} is fully refunded` : `Refund recorded on ${creditNote.label}`,
        )
        // Left open, a second click would record the same refund again.
        onClose()
      } else if (result.unsure) {
        unsure()
      } else {
        setError(REFUND_PROBLEMS[result.problemType ?? ""] ?? result.error ?? "The refund could not be recorded.")
      }
    } catch {
      unsure()
    } finally {
      setPending(false)
    }
  }

  const wrong = refundAmountProblem(amount, creditNote.owed)
  const rest = Math.round((creditNote.owed - Number(amount)) * 1000) / 1000
  const missing = wrong ?? (day ? null : "Choose the date the money was given back.")

  return (
    <FormDialog
      small
      title="Record refund"
      description={`Money given back for ${creditNote.label}. A part of it is fine too.`}
      // The answer decides what happens next, so it cannot be closed before.
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={<SaveBlock label="Record refund" pending={pending} missing={missing} error={error} />}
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
          onChange={(event) => setAmount(event.target.value)}
          hint={
            !wrong && rest > 0
              ? `${formatSum(rest)} stays to give back.`
              : `${formatSum(creditNote.owed)} is left to give back.`
          }
        />
        <SelectField name="method" label="Given back by" value={method} onChange={(event) => setMethod(event.target.value as RefundMethod)}>
          {REFUND_METHODS.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SelectField>
      </div>
      <TextField
        name="reference"
        {...referenceField(method)}
        value={reference}
        maxLength={REFERENCE_LENGTH}
        onChange={(event) => setReference(event.target.value)}
      />
      <DayField label="Date given back" name="day" value={day} onChange={setDay} max={today} />
    </FormDialog>
  )
}
