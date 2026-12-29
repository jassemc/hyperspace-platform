import type { BookingDto } from "@/lib/service/HsService"

/** What the question before a cancellation says. After the start it is about the money, not the slot. */
export function cancelText(
  { status, isFree, startsAt }: Pick<BookingDto, "status" | "isFree" | "startsAt">,
  label: string,
  now: Date = new Date(),
): string {
  if (new Date(startsAt) > now) return `${label} will be released and the slot freed for others.`
  if (isFree || status === "pending") return `${label} has already started. Nothing was charged for it.`
  return (
    `${label} has already started. Its price is removed, or taken off a later invoice if it was ` +
    "invoiced, and credits it used go back to the customer. If the customer did not come, mark it as a " +
    "no-show instead: that keeps the price."
  )
}

/** A booking that still waits is declined, any other is cancelled. The API does the same for both. */
export function cancelWords(status: BookingDto["status"]) {
  return status === "pending"
    ? { title: "Decline this booking?", button: "Decline booking", busy: "Declining…", done: "declined", failed: "Failed to decline" }
    : { title: "Cancel this booking?", button: "Cancel booking", busy: "Cancelling…", done: "cancelled", failed: "Failed to cancel" }
}

/** The message after an answer. "This booking" reads well in a question, not here. */
export const doneText = (title: string | null | undefined, done: string) => `${title || "Booking"} ${done}`

/** Whether an edit really changes the extras. Sent unchanged they count as a change, which a closed booking refuses. */
export function extrasChanged(booked: string[], picked: string[]): boolean {
  const next = new Set(picked)
  return next.size !== new Set(booked).size || booked.some((id) => !next.has(id))
}
