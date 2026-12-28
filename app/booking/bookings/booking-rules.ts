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

/** Whether an edit really changes the extras. Sent unchanged they count as a change, which a closed booking refuses. */
export function extrasChanged(booked: string[], picked: string[]): boolean {
  const next = new Set(picked)
  return next.size !== new Set(booked).size || booked.some((id) => !next.has(id))
}
