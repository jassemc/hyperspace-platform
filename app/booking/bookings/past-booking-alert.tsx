"use client"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

/** An old date is easy to pick by mistake, so it is said out loud once before it is saved. */
export function PastBookingAlert({
  question,
  when,
  onConfirm,
  onBack,
}: Readonly<{
  question: { title: string; text: string }
  /** The day and the hours. */
  when: string
  onConfirm: () => void
  onBack: () => void
}>) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onBack()}>
      <AlertDialogContent>
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle className="text-2xl font-extrabold tracking-tight">{question.title}</AlertDialogTitle>
          <AlertDialogDescription className="text-base text-foreground">
            <b>{when}</b>. {question.text}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="outline" size="touch" className="flex-1" onClick={onBack}>
            Go back
          </Button>
          <Button type="button" size="touch" className="flex-1" onClick={onConfirm}>
            Yes, save it
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
