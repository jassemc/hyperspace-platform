"use client"

import { useEffect, useState } from "react"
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
import type { BookingDto } from "@/lib/service/HsService"
import { previewBringBackAction } from "./actions"
import { bringBackText } from "./bring-back"
import { CreditQuestionDialog } from "./credit-question-dialog"

/** Says what a cancelled booking costs before it is back. Mount it only while open: it reads that once. */
export function BringBackDialog({
  booking,
  pending,
  onOpenChange,
  onBringBack,
}: Readonly<{
  booking: BookingDto
  pending: boolean
  onOpenChange: (open: boolean) => void
  onBringBack: (useCredits: boolean) => void
}>) {
  const [answer, setAnswer] = useState<Awaited<ReturnType<typeof previewBringBackAction>> | null>(null)
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    let cancelled = false
    previewBringBackAction(booking.id)
      .catch(() => ({ error: "No answer came back. Close it and try again." }))
      .then((result) => !cancelled && setAnswer(result))
    return () => {
      cancelled = true
    }
  }, [booking.id])

  const preview = answer?.preview
  const customer = booking.member?.fullName || booking.company?.name || null

  if (asking && preview) {
    return (
      <CreditQuestionDialog
        choice={preview.choice}
        customer={customer}
        payLabel="Pay without credits"
        pending={pending}
        onAnswer={onBringBack}
        onBack={() => setAsking(false)}
      />
    )
  }

  return (
    <AlertDialog open onOpenChange={(open) => !pending && onOpenChange(open)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Bring this booking back?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div role="status" className="space-y-2">
              {(preview ? bringBackText(preview, booking) : [answer?.error ?? "Checking the time and the price…"]).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{answer?.error ? "Close" : "Leave it cancelled"}</AlertDialogCancel>
          {!answer?.error && (
            <Button
              disabled={!preview || pending}
              onClick={() => (preview && preview.choice.newCredits > 0 ? setAsking(true) : onBringBack(false))}
            >
              {pending ? "Bringing back…" : "Bring back"}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
