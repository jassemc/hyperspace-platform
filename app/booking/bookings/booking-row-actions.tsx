"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Ban, Check, Edit, Eye, MoreHorizontal, UserX } from "lucide-react"
import type { BookingDto } from "@/lib/service/HsService"
import { CancelBookingAlert } from "./cancel-booking-alert"
import { ConfirmBookingDialog } from "./confirm-booking-dialog"
import { MarkNoShowAlert } from "./mark-no-show-alert"
import { useBookingMutations } from "./use-booking-mutations"

interface BookingRowActionsProps {
  booking: BookingDto
  onDetails: () => void
  onEdit: () => void
}

/**
 * One "⋯" trigger per row; the actions live in a dropdown. The question
 * dialogs are controlled from here rather than nested in menu items,
 * because the menu unmounts its content on close and would take an inline
 * dialog down with it.
 */
export function BookingRowActions({ booking, onDetails, onEdit }: Readonly<BookingRowActionsProps>) {
  const {
    label,
    pending,
    canConfirm,
    canCancel,
    canMarkNoShow,
    noShowHint,
    confirm,
    cancel,
    markNoShow,
  } = useBookingMutations(booking)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [noShowOpen, setNoShowOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const confirmHint = canConfirm ? undefined : "Only a waiting booking can be confirmed"
  const cancelHint = canCancel
    ? undefined
    : booking.status === "no_show"
      ? "Marked as a no-show"
      : "Already cancelled"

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
          <DropdownMenuItem onSelect={onDetails}>
            <Eye />
            Details
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onEdit}>
            <Edit />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!canConfirm} onSelect={() => setConfirmOpen(true)} title={confirmHint}>
            <Check />
            Confirm
          </DropdownMenuItem>
          {/* One-way status change, so it asks first. */}
          <DropdownMenuItem
            disabled={!canMarkNoShow}
            onSelect={() => setNoShowOpen(true)}
            title={noShowHint}
          >
            <UserX />
            Mark as no-show
          </DropdownMenuItem>
          {/* Cancelling frees the slot and cannot be undone here, so it asks first. */}
          <DropdownMenuItem
            variant="destructive"
            disabled={!canCancel}
            onSelect={() => setCancelOpen(true)}
            title={cancelHint}
          >
            <Ban />
            {canConfirm ? "Decline" : "Cancel booking"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelBookingAlert
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        label={label}
        pending={pending === "cancel"}
        onConfirm={async () => {
          if (await cancel()) setCancelOpen(false)
        }}
      />

      {/* Mounted only while open: ConfirmBookingDialog seeds its checkbox
          state from `partnerTagged` once, on mount, and the data table
          reuses this component instance for whichever row sits at this
          position — without the gate, a previous booking's free choice
          would survive into the next row's dialog. */}
      {confirmOpen && (
        <ConfirmBookingDialog
          onOpenChange={setConfirmOpen}
          booking={booking}
          pending={pending === "confirm"}
          // BookingCompanyDto on the row only carries id/name — no `tags` —
          // so there is no partner hint to pre-tick from here. A `tags`
          // field on that summary DTO would enable it; out of scope here.
          partnerTagged={false}
          onConfirm={async (opts) => {
            const answer = await confirm(opts)
            if (answer === true) setConfirmOpen(false)
            return answer
          }}
        />
      )}

      <MarkNoShowAlert
        open={noShowOpen}
        onOpenChange={setNoShowOpen}
        label={label}
        pending={pending === "no_show"}
        onConfirm={async () => {
          if (await markNoShow()) setNoShowOpen(false)
        }}
      />
    </>
  )
}
