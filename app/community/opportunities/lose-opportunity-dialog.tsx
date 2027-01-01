"use client"

import { useState } from "react"
import { Field, TextArea } from "@/components/form/fields"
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
import type { OpportunityDto } from "@/lib/service/HsService"
import { lostReasonGap } from "./lost-reason"
import { useOpportunityStage } from "./use-opportunity-stage"

/** Lost is the one stage that asks first: later on, the reason is all that tells why. */
export function LoseOpportunityDialog({ opportunity, onClose }: Readonly<{ opportunity: OpportunityDto; onClose: () => void }>) {
  const name = opportunity.member?.fullName || "Unnamed customer"
  const { pending, moveTo } = useOpportunityStage({ id: opportunity.id, name })
  const [reason, setReason] = useState("")
  const [asked, setAsked] = useState(false)
  const gap = lostReasonGap(reason)

  const lose = async () => {
    setAsked(true)
    if (!gap && (await moveTo("lost", reason))) onClose()
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Mark this opportunity as lost?</AlertDialogTitle>
          <AlertDialogDescription>{name} leaves the open opportunities. You can move it back later.</AlertDialogDescription>
        </AlertDialogHeader>
        <Field id="lost-reason" label="Reason" hint="For your team. It is not sent to the customer." problem={asked ? gap : null}>
          <TextArea
            id="lost-reason"
            maxLength={500}
            value={reason}
            disabled={pending}
            aria-required
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it open</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={lose}>
            {pending ? "Saving…" : "Mark as lost"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
