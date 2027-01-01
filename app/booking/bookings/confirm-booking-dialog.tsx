"use client"

import { useCallback, useState } from "react"
import { CheckField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { Notice } from "@/components/form/notice"
import { SaveBlock } from "@/components/form/summary"
import { useList } from "@/components/form/use-list"
import { getResource } from "@/lib/service"
import type { BookingCreditChoiceDto, BookingDto, ResourceDto } from "@/lib/service/HsService"
import { BookingDiscount } from "./booking-discount"
import { confirmWarning } from "./booking-rules"
import { CreditQuestionDialog } from "./credit-question-dialog"
import { type BookingChoice, startingChoice } from "./discount-lookup"
import { FreeReasonField, type FreeReasonChoice } from "./free-booking"
import { useBookingDiscounts } from "./use-booking-discounts"
import type { ConfirmOptions, ConfirmResult } from "./use-booking-mutations"

/**
 * Confirming a website request prices it and writes the charge, so the
 * one question worth asking first is "is this one on the house?".
 */
export function ConfirmBookingDialog({ onOpenChange, booking, pending, onConfirm }: Readonly<{
  onOpenChange: (open: boolean) => void
  booking: BookingDto
  pending: boolean
  /** Closes this when it is confirmed; can answer with a question instead. */
  onConfirm: (opts: ConfirmOptions) => Promise<ConfirmResult>
}>) {
  const [isFree, setIsFree] = useState(false)
  const [question, setQuestion] = useState<BookingCreditChoiceDto | null>(null)
  const [reason, setReason] = useState<FreeReasonChoice>("")
  const loadRoom = useCallback(async () => ({ results: [await getResource(booking.resourceId)] }), [booking.resourceId])
  const rooms = useList<ResourceDto>(loadRoom)
  const room = rooms.items?.[0]
  const kept = booking.discount ?? null
  const discounts = useBookingDiscounts(room, booking.requestedDiscountCode || null)
  const loading = (!room && !rooms.failed) || discounts.loading || discounts.readingCode
  /** Undefined until staff choose: then it follows what the request starts with. */
  const [changed, setChanged] = useState<BookingChoice | null>()
  const start = room && !loading ? startingChoice({ kept, answer: discounts.answer, room }) : null
  const choice = changed === undefined ? start : changed
  const warning = confirmWarning(booking)
  const customer = booking.member?.fullName || booking.company?.name || booking.title

  /** A free booking keeps no discount, so none is sent. */
  const given = (): Pick<ConfirmOptions, "discountId" | "voucherCode"> => {
    // Left out, the API gives the one that was kept for the request, as it was then.
    if (isFree || (kept && changed === undefined)) return {}
    if (choice) return "voucherCode" in choice ? { voucherCode: choice.voucherCode } : { discountId: choice.discountId }
    return kept ? { discountId: null } : {}
  }

  const confirm = async (useCredits?: boolean) => {
    const answer = await onConfirm({
      ...(isFree ? { isFree, freeReason: reason || undefined } : { isFree: false }),
      ...given(),
      ...(useCredits === undefined ? {} : { useCredits }),
    })
    setQuestion(typeof answer === "object" ? answer : null)
  }

  return (
    <FormDialog
      small
      title="Confirm this booking?"
      description={`${customer ? `${customer} gets` : "They get"} ${booking.resource.name}, and it is charged unless it is free.`}
      onClose={() => onOpenChange(false)}
      onSubmit={() => confirm()}
      aside={
        <SaveBlock
          label={isFree ? "Confirm as free" : "Confirm booking"}
          pending={pending}
          pendingLabel="Confirming…"
          // Confirmed before they are here, a code they were promised would be lost.
          missing={isFree ? (reason ? null : "Choose why it is free.") : loading ? "Loading the discounts…" : null}
          error={null}
        />
      }
    >
      {question && (
        <CreditQuestionDialog
          choice={question}
          customer={customer ?? null}
          payLabel="Pay without credits"
          pending={pending}
          onAnswer={confirm}
          onBack={() => setQuestion(null)}
        />
      )}
      {warning && <Notice>{warning}</Notice>}
      <CheckField name="isFree" checked={isFree} onChange={(event) => setIsFree(event.target.checked)}>
        It is free: no charge and no credits used
      </CheckField>
      {isFree ? (
        <FreeReasonField value={reason} onChange={setReason} />
      ) : (
        <BookingDiscount
          room={room}
          offered={discounts.offered}
          loading={loading}
          failed={discounts.failed || rooms.failed}
          note={discounts.note}
          value={choice}
          onChange={setChanged}
          kept={kept}
        />
      )}
    </FormDialog>
  )
}
