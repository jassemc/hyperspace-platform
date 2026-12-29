"use client"

import { useState } from "react"
import { Field, TextArea } from "@/components/form/fields"
import type { BookingDto } from "@/lib/service/HsService"
import { cancelText, cancelWords } from "./booking-rules"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface QuestionProps {
  booking: BookingDto
  label: string
  pending: boolean
  /** Gets why, as typed; empty when nothing was. */
  onConfirm: (reason: string) => void
}

/** Declining or cancelling frees the slot and cannot be undone here, so it asks first. */
export function CancelBookingAlert({
  open,
  onOpenChange,
  ...question
}: Readonly<QuestionProps & { open: boolean; onOpenChange: (open: boolean) => void }>) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        {/* Goes away with the dialog, so the reason of one booking never shows on the next. */}
        <Question {...question} />
      </AlertDialogContent>
    </AlertDialog>
  )
}

function Question({ booking, label, pending, onConfirm }: Readonly<QuestionProps>) {
  const [reason, setReason] = useState("")
  const words = cancelWords(booking.status)
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{words.title}</AlertDialogTitle>
        <AlertDialogDescription>
          {cancelText(booking, label)}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <Field id="cancel-reason" label="Reason (optional)" hint="For your team. It is not sent to the customer.">
        <TextArea
          id="cancel-reason"
          maxLength={500}
          value={reason}
          disabled={pending}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
        <Button variant="destructive" disabled={pending} onClick={() => onConfirm(reason)}>
          {pending ? words.busy : words.button}
        </Button>
      </AlertDialogFooter>
    </>
  )
}
