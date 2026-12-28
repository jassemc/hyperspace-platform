"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { formatSum } from "@/lib/format"
import type { PaymentMethod } from "@/lib/service/HsService"
import { recordPaymentAction } from "./actions"
import { PAYMENT_METHODS, referenceField, startAmount } from "./payment-methods"

/** The API's refusals for a payment, in the UI's words. */
const PAYMENT_PROBLEMS: Record<string, string> = {
  invoice_not_issued: "Issue this invoice before recording a payment on it.",
  invoice_void: "This invoice was voided; it can no longer take a payment.",
  invoice_already_paid: "This invoice is already fully paid.",
  payment_exceeds_balance: "This is more than what is left to pay. Reload to see the current amount.",
  withholding_reference_required: "Type the certificate number.",
}

export interface InvoiceToPay {
  id: string
  /** Its number, or what to call it without one. */
  label: string
  outstanding: number
}

/** Render it only while it is open, so it always starts from what is still owed. */
export function RecordPaymentDialog({
  invoice,
  onClose,
}: Readonly<{ invoice: InvoiceToPay; onClose: () => void }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [method, setMethod] = useState<PaymentMethod>("virement")
  const [amount, setAmount] = useState(() => startAmount(method, invoice.outstanding))
  const [reference, setReference] = useState("")

  const chooseMethod = (next: PaymentMethod) => {
    // An amount someone typed stays.
    if (amount === startAmount(method, invoice.outstanding)) setAmount(startAmount(next, invoice.outstanding))
    setMethod(next)
  }

  /** Closed, so nobody records it a second time without looking. */
  const unsure = () => {
    toast.error(`Could not confirm the payment on ${invoice.label}. Check the invoice before you try again.`, {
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
      formData.set("id", invoice.id)
      formData.set("amount", amount)
      formData.set("method", method)
      if (reference) formData.set("reference", reference)

      const result = await recordPaymentAction({}, formData)
      if (result.success) {
        toast.success(`Payment recorded on ${invoice.label}`)
        // Left open, a second click would record the same payment again.
        onClose()
        router.refresh()
      } else if (result.unsure) {
        unsure()
      } else {
        setError(PAYMENT_PROBLEMS[result.problemType ?? ""] ?? result.error ?? "The payment could not be recorded.")
      }
    } catch {
      unsure()
    } finally {
      setPending(false)
    }
  }

  const paid = Number(amount)
  const rest = Math.round((invoice.outstanding - paid) * 1000) / 1000
  const wrong = amount.trim() === "" || !(paid > 0) ? "Type an amount above 0." : rest < 0 ? `Only ${formatSum(invoice.outstanding)} is left to pay.` : null
  const { required, ...referenceText } = referenceField(method)
  const missing = wrong ?? (required && !reference.trim() ? "Type the certificate number." : null)

  return (
    <FormDialog
      small
      title="Record a payment"
      description={`For ${invoice.label}. A part of it is fine too.`}
      // The answer decides what happens next, so it cannot be closed before.
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={<SaveBlock label="Record payment" pending={pending} missing={missing} error={error} />}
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
          hint={!wrong && rest > 0 ? `${formatSum(rest)} stays open.` : `${formatSum(invoice.outstanding)} is left to pay.`}
        />
        <SelectField name="method" label="Paid by" value={method} onChange={(event) => chooseMethod(event.target.value as PaymentMethod)}>
          {PAYMENT_METHODS.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SelectField>
      </div>
      <TextField
        name="reference"
        {...referenceText}
        value={reference}
        onChange={(event) => setReference(event.target.value)}
      />
    </FormDialog>
  )
}
