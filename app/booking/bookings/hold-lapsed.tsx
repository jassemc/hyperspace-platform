import type { BookingDto } from "@/lib/service/HsService"
import { holdLapsed, REQUEST_HOLD_HOURS } from "./booking-status"

/** Beside a request that others can book over by now. Nothing on any other booking. */
export function HoldLapsed({ booking, now }: Readonly<{ booking: Pick<BookingDto, "status" | "updatedAt">; now?: Date }>) {
  if (!holdLapsed(booking, now)) return null
  return (
    <span
      className="text-sm"
      title={`Asked more than ${REQUEST_HOLD_HOURS} hours ago. Others can book this time. It can still be confirmed while the time is free.`}
    >
      No longer holds the time
    </span>
  )
}
