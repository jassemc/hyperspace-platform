import { dayKey } from "@/lib/format"
import type { BookingDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

type Cancelled = Pick<BookingDto, "status" | "isFree" | "startsAt">

/** What the question before a cancellation says. */
export function cancelText({ voucherCode, ...booking }: Cancelled & Pick<BookingDto, "voucherCode">, label: string, now: Date = new Date()): string {
  const text = releaseText(booking, label, now)
  return voucherCode ? `${text} Voucher ${voucherCode} can then be used again, unless its last day is over.` : text
}

/** After the start it is about the money, not the slot. */
function releaseText({ status, isFree, startsAt }: Cancelled, label: string, now: Date): string {
  if (new Date(startsAt) > now) return `${label} will be released and the slot freed for others.`
  if (isFree || status === "pending") return `${label} has already started. Nothing was charged for it.`
  return (
    `${label} has already started. Its price is removed, or taken off a later invoice or receipt if it ` +
    "was billed, and credits it used go back to the customer. If the customer did not come, mark it as a " +
    "no-show instead: that keeps the price."
  )
}

/** A booking that still waits is declined, any other is cancelled. The API does the same for both. */
export function cancelWords(status: BookingDto["status"]) {
  return status === "pending"
    ? { title: "Decline this booking?", button: "Decline booking", busy: "Declining…", done: "declined", failed: "Failed to decline" }
    : { title: "Cancel this booking?", button: "Cancel booking", busy: "Cancelling…", done: "cancelled", failed: "Failed to cancel" }
}

/** Whether declining it asks about its opportunity: only a website request brings one that is still open. */
export const asksAboutLead = ({ status, source }: Pick<BookingDto, "status" | "source">) =>
  status === "pending" && source === "public"

/** The message after an answer. "This booking" reads well in a question, not here. */
export const doneText = (title: string | null | undefined, done: string) => `${title || "Booking"} ${done}`

/** What to know before a request is confirmed whose time has begun; null while it is still to come. */
export function confirmWarning({ startsAt, endsAt }: Pick<BookingDto, "startsAt" | "endsAt">, now: Date = new Date()): string | null {
  if (new Date(startsAt) > now) return null
  return new Date(endsAt) > now ? "This time has already started." : "This time is already over. Confirm only if they came."
}

/** Whether an edit really changes the extras. Sent unchanged they count as a change, which a closed booking refuses. */
export function extrasChanged(booked: string[], picked: string[]): boolean {
  const next = new Set(picked)
  return next.size !== new Set(booked).size || booked.some((id) => !next.has(id))
}

export type BookingMutationKind = "confirm" | "cancel" | "no_show" | "no_show_undone" | "arrival" | "credits" | "bring_back"

export const TAKEN_SINCE = "Someone else has the room at this time now, so this booking cannot come back."

export const PROBLEMS: Record<string, string> = {
  no_show_requires_staff: "Only staff can flag a no-show.",
  no_show_before_start: "A booking can only be flagged as a no-show after its start time.",
  booking_conflict: "Another booking has the room at this time. Move one of the two, or decline this one.",
  room_blocked: "The room is blocked at this time. Remove the block on the card of the room first.",
  booking_not_pending: "This booking is no longer waiting for an answer. Reload to see its current state.",
  booking_not_no_show: "This booking is no longer a no-show. Reload to see its current state.",
  booking_not_confirmed: "Only the people of a confirmed booking can arrive. Reload to see its current state.",
  arrival_too_early: "Arrival can be marked from the day of the booking on.",
  booking_credits_fixed: "The credits of this booking can no longer be changed. Reload to see how it stands now.",
  booking_credits_unchanged: "The credits changed in the meantime. Reload and try again.",
  booking_not_cancelled: "This booking is no longer cancelled. Reload to see its current state.",
  booking_already_cancelled: "This booking is already cancelled.",
  discount_code_invalid:
    "The discount kept on this booking is archived or outside its dates. Pick another discount or \"No discount\".",
  voucher_not_found: "This code does not exist.",
  voucher_wrong_kind: "This voucher is for a membership, not for a room.",
  voucher_at_confirm: "A waiting booking takes a voucher when you confirm it.",
  voucher_changed: "The voucher of this booking changed in the meantime. Close the form and open it again.",
  discount_or_voucher: "Choose a discount or a voucher, not both.",
  discount_not_eligible: "This discount or voucher does not apply to this booking.",
  discount_not_found: "The discount kept on this booking no longer exists. Pick another discount or \"No discount\".",
}

/** Why a change was refused, in the words of the front desk. What has none keeps the words of the API. */
export function bookingMessage(
  kind: BookingMutationKind,
  { error, problemType = "" }: { error?: string; problemType?: string },
  fallback: string,
): string {
  if ((kind === "no_show_undone" || kind === "bring_back") && problemType === "booking_conflict") return TAKEN_SINCE
  return PROBLEMS[problemType] ?? error ?? fallback
}

/** A booking made just after it began is an ordinary one. */
const START_GRACE_MS = 15 * 60_000

/** What to ask before a time that began a while ago is saved; null when there is nothing to ask. */
export function pastQuestion(
  { startsAt, endsAt }: { startsAt: string; endsAt: string },
  now: Date = new Date(),
): { title: string; text: string } | null {
  if (now.getTime() - Date.parse(startsAt) <= START_GRACE_MS) return null
  const price = "It is saved and priced like any other booking."
  return Date.parse(endsAt) <= now.getTime()
    ? { title: "Book a time that is over?", text: price }
    : { title: "Book a time that has started?", text: price }
}

/** Whether its people can be marked as arrived: "no" before the day of a booking, and on one that is not confirmed. */
export function arrival(
  { status, startsAt, arrivedAt }: Pick<BookingDto, "status" | "startsAt" | "arrivedAt">,
  now: Date = new Date(),
): "no" | "waiting" | "arrived" {
  if (status !== "confirmed") return "no"
  if (arrivedAt) return "arrived"
  const day = (iso: string) => dayKey(iso, DEFAULT_TIMEZONE)
  return day(startsAt) <= day(now.toISOString()) ? "waiting" : "no"
}
