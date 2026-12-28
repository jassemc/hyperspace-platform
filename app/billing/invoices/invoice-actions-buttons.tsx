"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Banknote, Ban } from "lucide-react"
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
import { RecordPaymentDialog } from "./record-payment-dialog"

interface InvoiceActionButtonsProps {
  invoiceId: string
  // A draft invoice carries no number until it is issued.
  invoiceNumber: string | null
  outstanding: number
  canPay: boolean
  canVoid: boolean
}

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
        toast.error(result.error ?? "Failed to void invoice")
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

export function InvoiceActionButtons({
  invoiceId,
  invoiceNumber,
  outstanding,
  canPay,
  canVoid,
}: Readonly<InvoiceActionButtonsProps>) {
  const label = invoiceNumber ?? "this draft invoice"

  const [paying, setPaying] = useState(false)
  const [voiding, setVoiding] = useState(false)

  return (
    <>
      {canPay && (
        <Button
          variant="outline"
          size="sm"
          title="Record a payment"
          className="text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-950 dark:border-green-800"
          onClick={() => setPaying(true)}
        >
          <Banknote className="h-4 w-4" />
          <span className="sr-only">Record payment</span>
        </Button>
      )}

      {paying && (
        <RecordPaymentDialog
          invoice={{ id: invoiceId, label, outstanding }}
          onClose={() => setPaying(false)}
        />
      )}

      {canVoid && (
        <Button
          variant="outline"
          size="sm"
          title="Void invoice"
          onClick={() => setVoiding(true)}
          className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-950 dark:border-red-800"
        >
          <Ban className="h-4 w-4" />
          <span className="sr-only">Void</span>
        </Button>
      )}
      <VoidInvoiceAlert invoiceId={invoiceId} label={label} open={voiding} onOpenChange={setVoiding} />
    </>
  )
}
