"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { BookingCreditChoiceDto, BookingDto, BookingFreeReason } from "@/lib/service/HsService"
import { cancelWords, doneText } from "./booking-rules"
import { cancelBookingAction, confirmBookingAction, markNoShowAction, setBookingCreditsAction } from "./actions"

export interface ConfirmOptions {
  isFree: boolean
  freeReason?: BookingFreeReason
  discountId?: string
  /** The answer to the credit question; left out until it is asked. */
  useCredits?: boolean
}

/** True when done, false when refused, or the question to answer before it is. */
export type ConfirmResult = boolean | BookingCreditChoiceDto

export type BookingMutationKind = "confirm" | "cancel" | "no_show" | "credits"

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

const BOOKING_PROBLEMS: Record<string, string> = {
  booking_conflict: "Another booking has the room at this time. Move one of the two, or decline this one.",
  booking_not_pending: "This booking is no longer waiting for an answer. Reload to see its current state.",
  booking_credits_fixed: "The credits of this booking can no longer be changed. Reload to see how it stands now.",
  booking_credits_unchanged: "The credits changed in the meantime. Reload and try again.",
  booking_already_cancelled: "This booking is already cancelled.",
  discount_code_invalid:
    "The discount kept on this booking is archived or outside its dates. Pick another discount or \"No discount\".",
  discount_not_found: "The discount kept on this booking no longer exists. Pick another discount or \"No discount\".",
}

/**
 * The API's problem types for this flow, in the UI's words. Anything
 * else falls through to the server's own message.
 */
function messageFor(result: { error?: string; problemType?: string }, fallback: string): string {
  if (result.problemType === "no_show_requires_staff") {
    return "Only staff can flag a no-show."
  }
  if (result.problemType === "no_show_before_start") {
    return "A booking can only be flagged as a no-show after its start time."
  }
  return BOOKING_PROBLEMS[result.problemType ?? ""] ?? result.error ?? fallback
}

/**
 * Confirm / cancel / no-show for one booking, shared by the row menu and
 * the panel so the two cannot drift. Resolves to true on success
 * so a caller can close whatever it had open.
 */
export function useBookingMutations(booking: BookingDto) {
  const router = useRouter()
  const [pending, setPending] = useState<BookingMutationKind | null>(null)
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
      const result = await action({}, formData)
      if (result.creditQuestion) return result.creditQuestion
      if (result.success) {
        toast.success(doneText(booking.title, done))
        router.refresh()
        return true
      }
      toast.error(messageFor(result, failed))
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
        toast.error(messageFor(result, "The credits could not be changed"))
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
        // Omitted entirely when nothing was picked — see confirmBookingAction.
        ...(opts.discountId ? { discountId: opts.discountId } : {}),
        ...(opts.useCredits === undefined ? {} : { useCredits: opts.useCredits ? "yes" : "no" }),
      }),
    setCredits,
    cancel: (reason: string) => run("cancel", cancelBookingAction, cancelling.done, cancelling.failed, { reason }),
    markNoShow: () =>
      run("no_show", markNoShowAction, "marked as a no-show", "Failed to mark as no-show"),
  }
}
