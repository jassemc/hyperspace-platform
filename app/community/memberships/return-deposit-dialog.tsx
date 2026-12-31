"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { formatHt } from "@/lib/format"
import { returnDepositAction } from "./actions"
import { DEPOSIT_PROBLEMS, depositAmountProblem } from "./deposit-return"

const HOW_TO_BILL =
  "Bill it under New invoice. On a ticket the money is recorded as given back at once; on a credit note, record the refund when you hand it over."

/** Mount it only while open, so it always starts from what is still held. */
export function ReturnDepositDialog({
  membershipId,
  label,
  held,
  onClose,
}: Readonly<{
  membershipId: string
  /** What to call the membership. */
  label: string
  /** The deposit still held, excluding VAT. */
  held: number
  onClose: () => void
}>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [amount, setAmount] = useState(String(held))

  const submit = async () => {
    setPending(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.set("id", membershipId)
      formData.set("amountHt", amount)
      formData.set("held", String(held))
      const result = await returnDepositAction({}, formData)
      if (result.success) {
        const href = result.chargesHref
        toast.success(`${formatHt(-(result.returnedHt ?? Number(amount)))} added to the charges for ${label}`, {
          description: HOW_TO_BILL,
          duration: 15_000,
          action: href ? { label: "See the charges", onClick: () => router.push(href) } : undefined,
        })
        // Left open, a second click would give the same deposit back again.
        onClose()
      } else {
        setError(DEPOSIT_PROBLEMS[result.problemType ?? ""] ?? result.error ?? "The deposit could not be given back.")
      }
    } catch {
      setError("The deposit could not be given back. Reload to see what is still held.")
    } finally {
      setPending(false)
    }
  }

  const wrong = depositAmountProblem(amount, held)
  const rest = Math.round((held - Number(amount)) * 1000) / 1000

  return (
    <FormDialog
      small
      title="Give back deposit"
      description={`A negative line is added to Charges. ${HOW_TO_BILL}`}
      // The answer decides what happens next, so it cannot be closed before.
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={<SaveBlock label="Give back deposit" pending={pending} missing={wrong} error={error} />}
    >
      <TextField
        name="amountHt"
        label="Amount, in TND HT"
        type="number"
        inputMode="decimal"
        min="0"
        step="0.001"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        hint={
          !wrong && rest > 0
            ? `${formatHt(rest)} stays held. VAT is added as it was charged.`
            : `${formatHt(held)} is held. VAT is added as it was charged.`
        }
      />
    </FormDialog>
  )
}
