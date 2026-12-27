import { useBeside } from "@/components/beside/use-beside"
import type { BookingDto } from "@/lib/service/HsService"
import { BookingPanel } from "./booking-panel"
import type { useSelectedBooking } from "./use-selected-booking"

/** The open booking at the side of the list or the calendar. */
export function useBookingBeside({
  selected,
  timeZone,
  onEdit,
}: Readonly<{
  selected: ReturnType<typeof useSelectedBooking>
  timeZone: string
  onEdit: (booking: BookingDto) => void
}>) {
  return useBeside({
    selected,
    noun: "booking",
    render: (booking, place) => (
      <BookingPanel key={booking.id} booking={booking} timeZone={timeZone} onEdit={onEdit} {...place} />
    ),
  })
}
