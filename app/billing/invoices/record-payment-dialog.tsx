"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { PaymentMethod } from "@/lib/service/HsService"
import { recordPaymentAction } from "./actions"

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "virement", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "check", label: "Check" },
]

/** The API's refusals for a payment, in the UI's words. */
const PAYMENT_PROBLEMS: Record<string, string> = {
  invoice_not_issued: "Issue this invoice before recording a payment on it.",
  invoice_void: "This invoice was voided; it can no longer take a payment.",
  invoice_already_paid: "This invoice is already fully paid.",
  payment_exceeds_balance: "This is more than what is left to pay. Reload to see the current amount.",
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
  // Without a trigger of its own, the dialog must hand focus back itself.
  const [opener] = useState(() => document.activeElement as HTMLElement | null)
  const [pending, setPending] = useState(false)
  const [amount, setAmount] = useState(String(invoice.outstanding))
  const [method, setMethod] = useState<PaymentMethod>("virement")
  const [reference, setReference] = useState("")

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
        toast.error(PAYMENT_PROBLEMS[result.problemType ?? ""] ?? result.error ?? "Failed to record payment")
      }
    } catch {
      unsure()
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent onCloseAutoFocus={() => opener?.focus()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Record a payment</AlertDialogTitle>
          <AlertDialogDescription>
            Against {invoice.label}. Partial payments are allowed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid gap-2">
            <Label htmlFor={`amount-${invoice.id}`}>Amount (TND)</Label>
            <Input
              id={`amount-${invoice.id}`}
              type="number"
              min="0"
              step="0.001"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`method-${invoice.id}`}>Method</Label>
            <select
              id={`method-${invoice.id}`}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            >
              {PAYMENT_METHODS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`reference-${invoice.id}`}>Reference</Label>
            <Input
              id={`reference-${invoice.id}`}
              placeholder="Transfer or receipt number"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button disabled={pending || !amount} onClick={submit}>
            {pending ? "Recording..." : "Record payment"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
