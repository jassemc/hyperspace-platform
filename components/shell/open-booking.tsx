"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"
import type { BookingDto } from "@/lib/service/HsService"
import { openBookingAction } from "./actions"

const BookingDetailsDialog = dynamic(() =>
  import("@/app/booking/bookings/booking-details-dialog").then((m) => m.BookingDetailsDialog),
)

/** Opens a booking's details over whatever page you are on. */
export function useOpenBooking() {
  const [opened, setOpened] = useState<{ booking: BookingDto; timeZone: string } | null>(null)

  const openBooking = async (id: string) => {
    const found = await openBookingAction(id).catch(() => null)
    if (found) setOpened(found)
    else toast.error("Could not open this booking. Try again.")
  }

  const bookingDialog = opened && (
    <BookingDetailsDialog
      booking={opened.booking}
      timeZone={opened.timeZone}
      open
      onOpenChange={(open) => {
        if (!open) setOpened(null)
      }}
    />
  )

  return { openBooking, bookingDialog }
}
