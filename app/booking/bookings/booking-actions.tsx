"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import type { BookingDto } from "@/lib/service/HsService"
import { CancelBookingAlert } from "./cancel-booking-alert"
import { ConfirmBookingDialog } from "./confirm-booking-dialog"
import { MarkNoShowAlert } from "./mark-no-show-alert"
import { useBookingMutations } from "./use-booking-mutations"

type Question = "confirm" | "cancel" | "no_show"

/** What staff can do with a booking, each asking first. On the blue head of the panel. */
export function BookingActions({
  booking,
  onEdit,
  onDone,
  disabled = false,
}: Readonly<{
  booking: BookingDto
  onEdit?: () => void
  /** The booking was confirmed, cancelled or marked: the question is closed. */
  onDone: () => void
  /** The booking is being read again, so what can be done may change. */
  disabled?: boolean
}>) {
  const { label, pending, canConfirm, canCancel, canMarkNoShow, confirm, cancel, markNoShow } =
    useBookingMutations(booking)
  const [asking, setAsking] = useState<Question | null>(null)
  const busy = disabled || pending !== null

  const answer = async <Result,>(saved: Promise<Result>): Promise<Result> => {
    const result = await saved
    if (result === true) {
      setAsking(null)
      onDone()
    }
    return result
  }
  const close = (open: boolean) => {
    if (!open) setAsking(null)
  }

  return (
    <>
      {canConfirm && (
        <Button variant="waiting" size="touch" disabled={busy} onClick={() => setAsking("confirm")}>
          Confirm booking
        </Button>
      )}
      {canCancel && (
        <Button variant="sky" size="touch" disabled={busy} onClick={() => setAsking("cancel")}>
          {canConfirm ? "Decline" : "Cancel booking"}
        </Button>
      )}
      {canMarkNoShow && (
        <Button variant="sky" size="touch" disabled={busy} onClick={() => setAsking("no_show")}>
          Mark as no-show
        </Button>
      )}
      {onEdit && (
        <Button variant="sky" size="touch" disabled={busy} onClick={onEdit}>
          Edit
        </Button>
      )}

      <MarkNoShowAlert
        open={asking === "no_show"}
        onOpenChange={close}
        label={label}
        pending={pending === "no_show"}
        onConfirm={() => answer(markNoShow())}
      />
      <CancelBookingAlert
        open={asking === "cancel"}
        onOpenChange={close}
        label={label}
        pending={pending === "cancel"}
        onConfirm={() => answer(cancel())}
      />
      {/* Mounted only while open: it seeds its choices from the booking once, on mount. */}
      {asking === "confirm" && (
        <ConfirmBookingDialog
          onOpenChange={close}
          booking={booking}
          pending={pending === "confirm"}
          partnerTagged={false}
          onConfirm={(opts) => answer(confirm(opts))}
        />
      )}
    </>
  )
}
