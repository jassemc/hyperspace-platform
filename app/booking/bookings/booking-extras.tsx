"use client"

import { ExtraTagPicker } from "@/components/extra-tag-picker"
import type { ResourceDto } from "@/lib/service/HsService"
import { extrasChanged } from "./booking-rules"

/** The add-ons the chosen room offers; nothing when it offers none. */
export function BookingExtras({
  room,
  value,
  onChange,
  editing,
  initialExtraIds,
}: Readonly<{
  room: ResourceDto | undefined
  value: string[]
  onChange: (ids: string[]) => void
  editing: boolean
  initialExtraIds: string[]
}>) {
  /**
   * The resource's extras, DEDUPED across its rates. Extras are many-to-many
   * with rates (`resource_rate_extras`), and a room normally carries several
   * rates — hourly, weekend, half-day, day, flat — with the same add-ons
   * attached to each. Flat-mapping them without deduping therefore yields one
   * row per rate: the seeded meeting room has five rates all offering
   * catering, so the list rendered "Catering" five times under the same
   * `key={extra.id}`, and checking two of them posted the same `extraIds`
   * twice. Keyed by id, so the last rate to mention an extra wins — they are
   * the same catalog row either way.
   */
  const availableExtras = [
    ...new Map(
      (room?.rates ?? [])
        .flatMap((rate) => rate.extras ?? [])
        .map((extra) => [extra.id, extra] as const)
    ).values(),
  ]
  // An extra that was booked but has since been detached from the room's
  // rates still needs a tag, or the user could never remove it — and the
  // API refuses the patch (`extra_not_offered`) while it is selected.
  const bookedButGone = initialExtraIds
    .filter((id) => !availableExtras.some((extra) => extra.id === id))
    .map((id) => ({ id, name: "No longer offered", priceHt: 0 }))
  const pickerExtras = [...availableExtras, ...bookedButGone]

  if (pickerExtras.length === 0) return null

  return (
    <div role="group" aria-labelledby="booking-extras-label">
      <p id="booking-extras-label" className="text-lg font-bold">Extras</p>
      {/* Tells updateBookingAction to send the extras, so an empty
          selection means "remove all" and not "left as they were". */}
      {editing && extrasChanged(initialExtraIds, value) && <input type="hidden" name="extrasEdited" value="1" />}
      <div className="mt-2">
        <ExtraTagPicker extras={pickerExtras} value={value} name="extraIds" onChange={onChange} />
      </div>
      {editing && (
        <p className="mt-1.5 text-sm text-muted-foreground">
          Extras you keep stay at the price they were booked at. New ones use today’s price.
        </p>
      )}
    </div>
  )
}
