"use client"

import { useState } from "react"
import { Coins, Loader2, MoreHorizontal, Undo2 } from "lucide-react"
import { panelIconButton } from "@/components/beside/panel"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { BookingCreditOptionsDto, BookingDto } from "@/lib/service/HsService"
import { toast } from "sonner"
import { getCreditOptionsAction } from "./actions"
import { BookingActionItems, type BookingQuestion } from "./booking-action-items"
import { BringBackDialog } from "./bring-back-dialog"
import { CancelBookingAlert } from "./cancel-booking-alert"
import { ConfirmBookingDialog } from "./confirm-booking-dialog"
import { spendLabel } from "./credit-question"
import { CreditQuestionDialog, CreditReturnDialog } from "./credit-question-dialog"
import { MarkNoShowAlert } from "./mark-no-show-alert"
import { useBookingMutations } from "./use-booking-mutations"

/** What staff can do with a booking, behind one "⋯" on the blue head of the panel. */
export function BookingActions({
  booking,
  customer,
  creditOptions,
  onEdit,
  onDone,
  disabled = false,
}: Readonly<{
  booking: BookingDto
  customer: string
  /** What can change about its credits, once that is known. */
  creditOptions?: BookingCreditOptionsDto | null
  onEdit?: () => void
  /** The booking was confirmed, cancelled or marked: the question is closed. */
  onDone: () => void
  /** The booking is being read again, so what can be done may change. */
  disabled?: boolean
}>) {
  const can = useBookingMutations(booking)
  const { label, pending, confirm, cancel, markNoShow, bringBack, setCredits } = can
  const [asking, setAsking] = useState<BookingQuestion | null>(null)
  /** Fresh from the API, so the question never shows figures from when the panel opened. */
  const [credits, setCreditsAsked] = useState<BookingCreditOptionsDto | null>(null)
  const [loading, setLoading] = useState(false)
  const busy = disabled || loading || pending !== null
  const hasCredits = Boolean(creditOptions?.use || creditOptions?.giveBack)
  const hasActions = (onEdit && can.canEdit) || hasCredits || can.canConfirm || can.canMarkNoShow || can.canUndoNoShow || can.canBringBack || can.canCancel

  const askCredits = async (kind: "use" | "giveBack") => {
    setLoading(true)
    const now = await getCreditOptionsAction(booking.id).catch(() => null)
    setLoading(false)
    if (now?.[kind]) setCreditsAsked({ use: null, giveBack: null, [kind]: now[kind] })
    else toast.error("The credits could not be loaded, or they changed. Reload and try again.")
  }
  const changeCredits = async (useCredits: boolean) => {
    if (!(await setCredits(useCredits))) return
    setCreditsAsked(null)
    onDone()
  }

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
      {hasActions && (
        // Non-modal, as in the rows: a modal menu that opens a dialog can leave the page locked.
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger disabled={busy} className={panelIconButton}>
            {loading || pending !== null ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <MoreHorizontal className="size-5" />
            )}
            <span className="sr-only">Open actions for {label}</span>
          </DropdownMenuTrigger>
          {/* On a phone the panel is a sheet, which turns off clicks on all that is drawn outside it. */}
          <DropdownMenuContent align="end" className="pointer-events-auto">
            <BookingActionItems can={can} onEdit={onEdit} onAsk={setAsking} onChange={(change) => answer(can[change]())} onlyPossible>
              {hasCredits && (
                <>
                  {creditOptions?.use && (
                    <DropdownMenuItem onSelect={() => askCredits("use")}>
                      <Coins />
                      {spendLabel(creditOptions.use)}
                    </DropdownMenuItem>
                  )}
                  {creditOptions?.giveBack && (
                    <DropdownMenuItem onSelect={() => askCredits("giveBack")}>
                      <Undo2 />
                      Give credits back
                    </DropdownMenuItem>
                  )}
                </>
              )}
            </BookingActionItems>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {credits?.use && (
        <CreditQuestionDialog
          choice={credits.use}
          customer={customer}
          pending={pending === "credits"}
          onAnswer={() => changeCredits(true)}
          onBack={() => setCreditsAsked(null)}
        />
      )}
      {credits?.giveBack && (
        <CreditReturnDialog
          choice={credits.giveBack}
          pending={pending === "credits"}
          onConfirm={() => changeCredits(false)}
          onBack={() => setCreditsAsked(null)}
        />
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
        booking={booking}
        label={label}
        pending={pending === "cancel"}
        onConfirm={(reason, closeLead) => answer(cancel(reason, closeLead))}
      />
      {asking === "bring_back" && (
        <BringBackDialog
          onOpenChange={close}
          booking={booking}
          pending={pending === "bring_back"}
          onBringBack={(useCredits) => answer(bringBack(useCredits))}
        />
      )}
      {/* Mounted only while open: it seeds its choices from the booking once, on mount. */}
      {asking === "confirm" && (
        <ConfirmBookingDialog
          onOpenChange={close}
          booking={booking}
          pending={pending === "confirm"}
          onConfirm={(opts) => answer(confirm(opts))}
        />
      )}
    </>
  )
}
