import type { ComponentProps } from "react"
import { BookingSlotPicker } from "./booking-slot-picker"

/** When the booking is, under its heading. */
export function BookingTimeField(props: Readonly<ComponentProps<typeof BookingSlotPicker>>) {
  return (
    <div role="group" aria-labelledby="booking-when-label">
      <p id="booking-when-label" className="text-lg font-bold">Time</p>
      <BookingSlotPicker {...props} />
    </div>
  )
}
