"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { BookingCreditChoiceDto, BookingDto, BookingFreeReason } from "@/lib/service/HsService"
import { arrival, bookingMessage, cancelWords, doneText, type BookingMutationKind } from "./booking-rules"
import { arrivalAction, bringBackAction, cancelBookingAction, confirmBookingAction, markNoShowAction, setBookingCreditsAction, undoNoShowAction } from "./actions"

export interface ConfirmOptions {
  isFree: boolean
  freeReason?: BookingFreeReason
  /** Null takes off the one that was kept for the request. */
  discountId?: string | null
  /** In the place of a discount. */
  voucherCode?: string
  /** The answer to the credit question; left out until it is asked. */
  useCredits?: boolean
}

/** True when done, false when refused, or the question to answer before it is. */
export type ConfirmResult = boolean | BookingCreditChoiceDto

/**
 * Why a booking cannot be flagged as a no-show right now, or null when it
 * can. Mirrors the API's own rules (only confirmed/pending rows, and only
 * once the start time has passed) so the menu is disabled with a reason
 * instead of round-tripping to a 422.
 */
export function noShowBlocker(booking: BookingDto, now: Date = new Date()): string | null {
  if (booking.status === "no_show") return "Already marked as a no-show"
  if (booking.status === "cancelled") return "Cancelled bookings cannot be a no-show"
  if (new Date(booking.startsAt) > now) return "The booking has not started yet"
  return null
}

/**
 * Confirm / cancel / no-show for one booking, shared by the row menu and
 * the panel so the two cannot drift. Resolves to true on success
 * so a caller can close whatever it had open.
 */
export function useBookingMutations(booking: BookingDto) {
  const router = useRouter()
  const [pending, setPending] = useState<BookingMutationKind | null>(null)
  /** A confirmation without a clear answer may have gone through. */
  const unsure = useRef(false)
  const label = booking.title || "This booking"

  const send = async (
    kind: BookingMutationKind,
    action: typeof confirmBookingAction,
    done: string,
    failed: string,
    fields: Record<string, string> = {}
  ): Promise<ConfirmResult> => {
    setPending(kind)
    try {
      const formData = new FormData()
      formData.set("id", booking.id)
      for (const [key, value] of Object.entries(fields)) formData.set(key, value)
      const result = await action({ unsure: kind === "confirm" && unsure.current }, formData)
      if (kind === "confirm") unsure.current = Boolean(result.unsure)
      if (result.creditQuestion) return result.creditQuestion
      if (result.success) {
        const words = doneText(booking.title, done)
        toast.success(result.note ? `${words}. ${result.note}` : words)
        router.refresh()
        return true
      }
      toast.error(bookingMessage(kind, result, failed))
      return false
    } catch {
      if (kind === "confirm") unsure.current = true
      toast.error("No answer came back, so this may or may not be saved. Look at the booking before you try again.")
      router.refresh()
      return false
    } finally {
      setPending(null)
    }
  }

  const setCredits = async (useCredits: boolean): Promise<boolean> => {
    setPending("credits")
    try {
      const result = await setBookingCreditsAction(booking.id, useCredits)
      if (!result.success) {
        toast.error(bookingMessage("credits", result, "The credits could not be changed"))
        return false
      }
      toast.success(useCredits ? "Paid with credits" : "Credits given back")
      router.refresh()
      return true
    } finally {
      setPending(null)
    }
  }

  const run = async (...sent: Parameters<typeof send>) => (await send(...sent)) === true

  const noShowHint = noShowBlocker(booking)
  const canConfirm = booking.status === "pending"
  const canCancel = booking.status !== "cancelled" && booking.status !== "no_show"

  const cancelling = cancelWords(booking.status)

  return {
    label,
    pending,
    canEdit: booking.status !== "cancelled",
    editHint: booking.status === "cancelled" ? "A cancelled booking cannot be edited" : undefined,
    canConfirm,
    canCancel,
    canMarkNoShow: noShowHint === null,
    /** Set only when `canMarkNoShow` is false; suitable as a tooltip. */
    noShowHint: noShowHint ?? undefined,
    confirmHint: canConfirm ? undefined : "Only a waiting booking can be confirmed",
    cancelHint: canCancel
      ? undefined
      : booking.status === "no_show"
        ? "Marked as a no-show"
        : "Already cancelled",
    confirm: (opts: ConfirmOptions = { isFree: false }) =>
      send("confirm", confirmBookingAction, opts.isFree ? "confirmed as free" : "confirmed", "Failed to confirm", {
        ...(opts.isFree ? { isFree: "on", freeReason: opts.freeReason ?? "" } : {}),
        // Left out when nothing was picked, and "" for null: see confirmBookingAction.
        ...(opts.discountId === undefined ? {} : { discountId: opts.discountId ?? "" }),
        ...(opts.voucherCode ? { voucherCode: opts.voucherCode } : {}),
        ...(opts.useCredits === undefined ? {} : { useCredits: opts.useCredits ? "yes" : "no" }),
      }),
    setCredits,
    cancel: (reason: string, closeLead = false) =>
      run("cancel", cancelBookingAction, cancelling.done, cancelling.failed, { reason, ...(closeLead && { closeLead: "yes" }) }),
    markNoShow: () =>
      run("no_show", markNoShowAction, "marked as a no-show", "Failed to mark as no-show"),
    arrival: arrival(booking),
    markArrived: () => run("arrival", arrivalAction, "marked as arrived", "Failed to mark as arrived", { arrived: "yes" }),
    undoArrival: () => run("arrival", arrivalAction, "is no longer marked as arrived", "Failed to undo the arrival"),
    canBringBack: booking.status === "cancelled",
    bringBack: (useCredits: boolean) =>
      run("bring_back", bringBackAction, "is back", "Failed to bring the booking back", { useCredits: useCredits ? "yes" : "no" }),
    canUndoNoShow: booking.status === "no_show",
    undoNoShow: () => run("no_show_undone", undoNoShowAction, "is no longer a no-show", "Failed to take the no-show back"),
  }
}
