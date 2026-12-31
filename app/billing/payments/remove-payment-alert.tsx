"use client"

import { useState } from "react"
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
import { formatSum } from "@/lib/format"
import type { PaymentListItemDto } from "@/lib/service/HsService"
import { deletePaymentAction } from "./actions"
import { CORRECTION_PROBLEMS } from "./payment-correction"

const FAILED = "Could not confirm that it was removed. Reload the page and look before you try again."

export function RemovePaymentAlert({
  payment: { id, kind, amount, invoice },
  open,
  onOpenChange,
}: Readonly<{ payment: PaymentListItemDto; open: boolean; onOpenChange: (open: boolean) => void }>) {
  const [pending, setPending] = useState(false)
  const refund = kind === "refund"

  const onRemove = async () => {
    setPending(true)
    try {
      const { success, error, problemType } = await deletePaymentAction(id)
      if (success) {
        toast.success(refund ? "Refund removed" : "Payment removed")
        onOpenChange(false)
      } else {
        toast.error(CORRECTION_PROBLEMS[problemType ?? ""] ?? error ?? FAILED)
      }
    } catch {
      toast.error(FAILED)
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Remove this {kind} of {formatSum(amount)}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {refund
              ? `${invoice.number} then has this amount to give back again. The credit note keeps a note of it.`
              : `${invoice.number} then has this amount left to pay again. The invoice keeps a note of it.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={onRemove}>
            {pending ? "Removing…" : `Remove ${kind}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
