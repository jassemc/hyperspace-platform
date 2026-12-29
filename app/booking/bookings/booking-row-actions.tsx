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
  const { label, pending, confirm, cancel, markNoShow } = can
  const [asking, setAsking] = useState<BookingQuestion | null>(null)
  const close = (open: boolean) => {
    if (!open) setAsking(null)
  }

  // A cancelled booking has nothing left to do, so no menu of grey items.
  if (!can.canEdit && !can.canConfirm && !can.canMarkNoShow && !can.canCancel) return null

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
          <BookingActionItems can={can} onEdit={onEdit} onAsk={setAsking} onChange={(change) => can[change]()} />
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelBookingAlert
        open={asking === "cancel"}
        onOpenChange={close}
        booking={booking}
        label={label}
        pending={pending === "cancel"}
        onConfirm={async (reason) => {
          if (await cancel(reason)) setAsking(null)
        }}
      />

      {/* Mounted only while open: ConfirmBookingDialog seeds its checkbox
          state from `partnerTagged` once, on mount, and the data table
          reuses this component instance for whichever row sits at this
          position — without the gate, a previous booking's free choice
          would survive into the next row's dialog. */}
      {asking === "confirm" && (
        <ConfirmBookingDialog
          onOpenChange={close}
          booking={booking}
          pending={pending === "confirm"}
          // BookingCompanyDto on the row only carries id/name — no `tags` —
          // so there is no partner hint to pre-tick from here. A `tags`
          // field on that summary DTO would enable it; out of scope here.
          partnerTagged={false}
          onConfirm={async (opts) => {
            const answer = await confirm(opts)
            if (answer === true) setAsking(null)
            return answer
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
