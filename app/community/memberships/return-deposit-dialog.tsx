"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { HtField } from "@/components/form/price-fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { formatHt, formatTtc } from "@/lib/format"
import { returnDepositAction } from "./actions"
import { BILL_WHAT_GOES_BACK, DEPOSIT_PROBLEMS, depositAmountProblem } from "./deposit-return"

/** Mount it only while open, so it always starts from what is still held. */
export function ReturnDepositDialog({
  membershipId,
  label,
  held,
  heldTtc,
  vatRate,
  onClose,
}: Readonly<{
  membershipId: string
  /** What to call the membership. */
  label: string
  /** The deposit still held, excluding VAT. */
  held: number
  /** The same with VAT. */
  heldTtc: number | null
  /** Null when it is held at more than one rate. */
  vatRate: number | null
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
        toast.success(`${result.returnedTtc === undefined ? formatHt(-Number(amount)) : formatTtc(-result.returnedTtc)} added to the charges for ${label}`, {
          description: BILL_WHAT_GOES_BACK,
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
  const vatNote = vatRate === null ? " VAT is added as it was charged." : ""
  const rest = Math.round((held - Number(amount)) * 1000) / 1000

  return (
    <FormDialog
      small
      title="Give back deposit"
      description={`A negative line is added to Charges. ${BILL_WHAT_GOES_BACK}`}
      // The answer decides what happens next, so it cannot be closed before.
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={<SaveBlock label="Give back deposit" pending={pending} missing={wrong} error={error} />}
    >
      <HtField
        name="amountHt"
        label="Amount, in TND HT"
        vatRate={vatRate}
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        hint={
          !wrong && rest > 0
            ? `${formatHt(rest)} stays held.${vatNote}`
            : `${heldTtc === null ? "" : `${formatTtc(heldTtc)}, `}${formatHt(held)} is held.${vatNote}`
        }
      />
    </FormDialog>
  )
}
