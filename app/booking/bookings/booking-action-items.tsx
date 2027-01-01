import type { ReactNode } from "react"
import { Ban, Check, Edit, Undo2, UserCheck, UserX } from "lucide-react"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import type { useBookingMutations } from "./use-booking-mutations"

export type BookingQuestion = "confirm" | "cancel" | "no_show" | "bring_back"
/** What is done at once, because the menu can take it back. */
export type BookingChange = "undoNoShow" | "markArrived" | "undoArrival"

/** The same list behind the "⋯" of a row and of the details. A row greys out what cannot be done now, the details leave it out. */
export function BookingActionItems({
  can,
  onEdit,
  onAsk,
  onChange,
  onlyPossible = false,
  children,
}: Readonly<{
  can: Pick<
    ReturnType<typeof useBookingMutations>,
    "canEdit" | "editHint" | "canConfirm" | "canCancel" | "canMarkNoShow" | "canUndoNoShow" | "canBringBack" | "arrival" | "confirmHint" | "cancelHint" | "noShowHint"
  >
  /** Left out where the page has no booking form. */
  onEdit?: () => void
  /** These free the room or cost money, so each asks first. */
  onAsk: (question: BookingQuestion) => void
  onChange: (change: BookingChange) => void
  /** Leave out what cannot be done now, instead of greying it out. */
  onlyPossible?: boolean
  /** More items, under "Edit". */
  children?: ReactNode
}>) {
  const shows = (possible: boolean) => possible || !onlyPossible
  const edits = onEdit && shows(can.canEdit)
  const asks = can.arrival !== "no" || shows(can.canConfirm || can.canMarkNoShow || can.canUndoNoShow || can.canBringBack || can.canCancel)

  return (
    <>
      {edits && (
        <DropdownMenuItem disabled={!can.canEdit} onSelect={onEdit} title={can.editHint}>
          <Edit />
          Edit
        </DropdownMenuItem>
      )}
      {children}
      {(edits || children) && asks && <DropdownMenuSeparator />}
      {can.arrival !== "no" && (
        <DropdownMenuItem onSelect={() => onChange(can.arrival === "arrived" ? "undoArrival" : "markArrived")}>
          {can.arrival === "arrived" ? <Undo2 /> : <UserCheck />}
          {can.arrival === "arrived" ? "Undo arrival" : "Mark as arrived"}
        </DropdownMenuItem>
      )}
      {shows(can.canConfirm) && (
        <DropdownMenuItem disabled={!can.canConfirm} onSelect={() => onAsk("confirm")} title={can.confirmHint}>
          <Check />
          Confirm
        </DropdownMenuItem>
      )}
      {can.canUndoNoShow && (
        <DropdownMenuItem onSelect={() => onChange("undoNoShow")}>
          <Undo2 />
          Undo no-show
        </DropdownMenuItem>
      )}
      {!can.canUndoNoShow && shows(can.canMarkNoShow) && (
        <DropdownMenuItem disabled={!can.canMarkNoShow} onSelect={() => onAsk("no_show")} title={can.noShowHint}>
          <UserX />
          Mark as no-show
        </DropdownMenuItem>
      )}
      {can.canBringBack && (
        <DropdownMenuItem onSelect={() => onAsk("bring_back")}>
          <Undo2 />
          Bring back
        </DropdownMenuItem>
      )}
      {shows(can.canCancel) && (
        <DropdownMenuItem
          variant="destructive"
          disabled={!can.canCancel}
          onSelect={() => onAsk("cancel")}
          title={can.cancelHint}
        >
          <Ban />
          {can.canConfirm ? "Decline" : "Cancel booking"}
        </DropdownMenuItem>
      )}
    </>
  )
}
