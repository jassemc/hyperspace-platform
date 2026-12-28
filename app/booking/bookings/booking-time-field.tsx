"use client"

import { useState } from "react"
import { todayIn } from "@/components/booking/calendar/types"
import { Button } from "@/components/ui/button"
import { DateTimeField } from "@/components/ui/date-time-field"
import { Label } from "@/components/ui/label"
import { BookingSlotPicker, type SlotValue } from "./booking-slot-picker"
import { applyHalf } from "./slot-draft"

/**
 * When the booking is: picked from the room's free times, or typed. Staff do
 * book outside opening hours, so the free times are not the only way in.
 */
export function BookingTimeField({
  resourceId,
  timeZone,
  value,
  onChange,
  excludeBookingId,
  reloadOn,
}: Readonly<{
  resourceId: string
  timeZone: string
  /** Can be half a pair while it is being typed. */
  value: SlotValue | null
  onChange: (value: SlotValue | null) => void
  excludeBookingId?: string
  /** A refused save: the time may have been taken meanwhile. */
  reloadOn?: unknown
}>) {
  const [typed, setTyped] = useState(false)
  /** One calendar at a time. */
  const [picking, setPicking] = useState<"startsAt" | "endsAt" | null>(null)
  const calendar = (half: "startsAt" | "endsAt") => ({
    today: todayIn(timeZone),
    picking: picking === half,
    onPickingChange: (open: boolean) => setPicking(open ? half : null),
  })
  const change = (half: "startsAt" | "endsAt") => (next: string) => onChange(applyHalf(value, half, next))

  return (
    <div role="group" aria-labelledby="booking-when-label">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p id="booking-when-label" className="text-lg font-bold">Time</p>
        {resourceId && (
          <Button type="button" variant="link" className="h-11 px-0 text-base" onClick={() => setTyped((now) => !now)}>
            {typed ? "Show the free times" : "Type a time instead"}
          </Button>
        )}
      </div>

      {typed && resourceId ? (
        // The names are inert on purpose: the form posts the times itself,
        // and a second `startsAt` would be read instead.
        <div className="mt-2 grid items-start gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="startsAt" className="text-base">Starts</Label>
            <DateTimeField
              {...calendar("startsAt")}
              id="startsAt"
              label="Starts"
              name="startsAt__manual"
              value={value?.startsAt ?? ""}
              onChange={change("startsAt")}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="endsAt" className="text-base">Ends</Label>
            <DateTimeField
              {...calendar("endsAt")}
              id="endsAt"
              label="Ends"
              name="endsAt__manual"
              value={value?.endsAt ?? ""}
              min={value?.startsAt}
              onChange={change("endsAt")}
            />
          </div>
        </div>
      ) : (
        <BookingSlotPicker
          resourceId={resourceId}
          timeZone={timeZone}
          // Half a pair must not reach it: it reads a month out of the start.
          value={value?.startsAt && value.endsAt ? value : null}
          onChange={onChange}
          excludeBookingId={excludeBookingId}
          reloadOn={reloadOn}
        />
      )}
    </div>
  )
}
