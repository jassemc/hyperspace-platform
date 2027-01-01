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
import { apiString } from "@/lib/api-value"
import { formatTtc } from "@/lib/format"
import type { ChargeDto } from "@/lib/service/HsService"
import { deleteChargeAction } from "./actions"
import { CHARGE_PROBLEMS } from "./charge-problems"

const FAILED = "Could not delete the charge. Reload the page and try again."

export function DeleteChargeAlert({
  charge,
  open,
  onOpenChange,
}: Readonly<{ charge: ChargeDto; open: boolean; onOpenChange: (open: boolean) => void }>) {
  const [pending, setPending] = useState(false)
  // One that can still be deleted is on a draft, if it is on anything.
  const onDraft = Boolean(apiString(charge.invoiceId))

  const onDelete = async () => {
    setPending(true)
    try {
      const { success, error, problemType } = await deleteChargeAction(charge.id)
      if (success) {
        toast.success("Charge deleted")
        onOpenChange(false)
      } else {
        toast.error(CHARGE_PROBLEMS[problemType ?? ""] ?? error ?? FAILED)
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
          <AlertDialogTitle>Delete this charge?</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {charge.description}, {formatTtc(charge.amountHt + charge.vat)}. {onDraft ? "The draft invoice it is on gets a new total." : "It was never billed, so nothing else changes."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={onDelete}>
            {pending ? "Deleting…" : "Delete charge"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
