"use client"

import { useRef, useState } from "react"
import { lostReasonGap } from "@/app/community/opportunities/lost-reason"
import { Choices, Field, TextArea } from "@/components/form/fields"
import type { BookingDto } from "@/lib/service/HsService"
import { asksAboutLead, cancelText, cancelWords } from "./booking-rules"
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
  /** Gets why, as typed, and whether the opportunity of the request is closed as lost with it. */
  onConfirm: (reason: string, closeLead: boolean) => void
}

/** Declining or cancelling frees the slot, which someone else can take before it is brought back, so it asks first. */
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
  const [lead, setLead] = useState<"open" | "lost">("open")
  const [asked, setAsked] = useState(false)
  const words = cancelWords(booking.status)
  const closeLead = lead === "lost"
  const answer = useRef<HTMLTextAreaElement>(null)
  const gap = closeLead ? lostReasonGap(reason) : null
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{words.title}</AlertDialogTitle>
        <AlertDialogDescription>
          {cancelText(booking, label)}
        </AlertDialogDescription>
      </AlertDialogHeader>
      {asksAboutLead(booking) && (
        <Choices
          label="What happens to the opportunity?"
          name="cancel-lead"
          value={lead}
          onChange={setLead}
          labelClassName="text-base font-medium"
          options={[
            { value: "open", label: "Leave it as it is, to follow up" },
            { value: "lost", label: "Close the opportunity as lost" },
          ]}
        />
      )}
      <Field
        id="cancel-reason"
        label={closeLead ? "Reason" : "Reason (optional)"}
        hint={`For your team${closeLead ? ", kept on the opportunity too" : ""}. It is not sent to the customer.`}
        problem={asked ? gap : null}
      >
        <TextArea
          ref={answer}
          id="cancel-reason"
          aria-describedby="cancel-reason-note"
          aria-required={closeLead}
          aria-invalid={asked && gap !== null}
          maxLength={500}
          value={reason}
          disabled={pending}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
        <Button
          variant="destructive"
          disabled={pending}
          onClick={() => {
            setAsked(true)
            if (gap) answer.current?.focus()
            else onConfirm(reason, closeLead)
          }}
        >
          {pending ? words.busy : words.button}
        </Button>
      </AlertDialogFooter>
    </>
  )
}
