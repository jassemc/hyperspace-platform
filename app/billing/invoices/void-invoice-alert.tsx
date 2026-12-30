"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import { voidInvoiceAction } from "./actions"
import { VOID_PROBLEMS } from "./credit-note"

/** Voiding is irreversible, so it always confirms first. */
export function VoidInvoiceAlert({
  invoiceId,
  label,
  open,
  onOpenChange,
}: Readonly<{ invoiceId: string; label: string; open: boolean; onOpenChange: (open: boolean) => void }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const submitVoid = async () => {
    setPending(true)
    try {
      const formData = new FormData()
      formData.set("id", invoiceId)
      const result = await voidInvoiceAction({}, formData)
      if (result.success) {
        toast.success(`${label} voided`)
        onOpenChange(false)
        router.refresh()
      } else {
        toast.error(VOID_PROBLEMS[result.problemType ?? ""] ?? result.error ?? "Failed to void invoice")
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Void {label}?</AlertDialogTitle>
          <AlertDialogDescription>
            Voiding cannot be undone. The charges on it return to uninvoiced.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={submitVoid}>
            {pending ? "Voiding..." : "Void invoice"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
