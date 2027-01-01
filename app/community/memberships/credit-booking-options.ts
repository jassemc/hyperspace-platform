import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { textList } from "@/lib/action-state"
import type { TickOption } from "@/components/form/tick-list"
import { formatTtc } from "@/lib/format"
import type { CoverableBookingDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

/** Every booking counts until somebody takes it out, also one that comes up later. */
export const chosenBookings = (bookings: CoverableBookingDto[], leftOut: string[]) =>
  bookings.map(({ bookingId }) => bookingId).filter((id) => !leftOut.includes(id))

/** The ticked bookings; left out when there are none, which an older backend needs. */
export function postedBookings(formData: FormData): string[] | undefined {
  const ids = textList(formData, "creditBookingIds")
  return ids.length > 0 ? ids : undefined
}

function whatChanges({ credits, savingTtc }: CoverableBookingDto): string {
  if (credits === 0) return "No credits left for this one"
  return `Uses ${credits} ${credits === 1 ? "hour" : "hours"} of credits${savingTtc > 0 ? `, ${formatTtc(savingTtc)} less` : ""}`
}

export function creditBookingOptions(bookings: CoverableBookingDto[], leftOut: string[]): TickOption[] {
  return bookings.map((booking) => {
    const { day, time } = bookingWhen(booking, DEFAULT_TIMEZONE)
    return {
      value: booking.bookingId,
      label: `${booking.resourceName}, ${day}, ${time}`,
      detail: leftOut.includes(booking.bookingId) ? "Keeps its price" : whatChanges(booking),
    }
  })
}
