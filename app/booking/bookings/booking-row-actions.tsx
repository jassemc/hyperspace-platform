"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal } from "lucide-react"
import type { BookingDto } from "@/lib/service/HsService"
import { BookingActionItems, type BookingQuestion } from "./booking-action-items"
import { BringBackDialog } from "./bring-back-dialog"
import { CancelBookingAlert } from "./cancel-booking-alert"
import { ConfirmBookingDialog } from "./confirm-booking-dialog"
import { MarkNoShowAlert } from "./mark-no-show-alert"
import { useBookingMutations } from "./use-booking-mutations"

interface BookingRowActionsProps {
  booking: BookingDto
  onEdit: () => void
}

/**
 * One "⋯" trigger per row; the actions live in a dropdown. The question
 * dialogs are controlled from here rather than nested in menu items,
 * because the menu unmounts its content on close and would take an inline
 * dialog down with it.
 */
export function BookingRowActions({ booking, onEdit }: Readonly<BookingRowActionsProps>) {
  const can = useBookingMutations(booking)
  const { label, pending, confirm, cancel, markNoShow, bringBack } = can
  const [asking, setAsking] = useState<BookingQuestion | null>(null)
  const close = (open: boolean) => {
    if (!open) setAsking(null)
  }

  return (
    <>
      {/* Non-modal: a modal menu that hands off to a dialog races on the
          body's pointer-events lock and can leave the whole page unclickable
          once the dialog closes. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11" disabled={pending !== null}>
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Open actions for {label}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {/* A cancelled booking can only come back, so no grey items around it. */}
          <BookingActionItems can={can} onEdit={onEdit} onAsk={setAsking} onChange={(change) => can[change]()} onlyPossible={can.canBringBack} />
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelBookingAlert
        open={asking === "cancel"}
        onOpenChange={close}
        booking={booking}
        label={label}
        pending={pending === "cancel"}
        onConfirm={async (reason, closeLead) => {
          if (await cancel(reason, closeLead)) setAsking(null)
        }}
      />

      {/* Mounted only while open: the data table reuses this component
          instance for whichever row sits at this position — without the
          gate, a previous booking's free choice would survive into the
          next row's dialog. */}
      {asking === "confirm" && (
        <ConfirmBookingDialog
          onOpenChange={close}
          booking={booking}
          pending={pending === "confirm"}
          onConfirm={async (opts) => {
            const answer = await confirm(opts)
            if (answer === true) setAsking(null)
            return answer
          }}
        />
      )}

      {asking === "bring_back" && (
        <BringBackDialog
          onOpenChange={close}
          booking={booking}
          pending={pending === "bring_back"}
          onBringBack={async (useCredits) => {
            if (await bringBack(useCredits)) setAsking(null)
          }}
        />
      )}

      <MarkNoShowAlert
        open={asking === "no_show"}
        onOpenChange={close}
        label={label}
        pending={pending === "no_show"}
        onConfirm={async () => {
          if (await markNoShow()) setAsking(null)
        }}
      />
    </>
  )
}
