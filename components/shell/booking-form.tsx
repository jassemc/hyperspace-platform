"use client"

import { useState, type ComponentProps } from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"
import { bookingFormAction } from "./actions"

type Prefill = ComponentProps<typeof BookingFormDialog>["prefill"]

const BookingFormDialog = dynamic(() =>
  import("@/app/booking/bookings/booking-form-dialog").then((m) => m.BookingFormDialog),
)

/** Opens the booking form over whatever page you are on, optionally for one customer. */
export function useBookingForm(prefill?: Prefill) {
  // The prefill is kept from the moment of opening: the dialog starts over
  // when it changes, which would drop a room and time already picked.
  const [form, setForm] = useState<(Awaited<ReturnType<typeof bookingFormAction>> & { prefill: Prefill }) | null>(null)
  const [loading, setLoading] = useState(false)

  const openForm = async () => {
    setLoading(true)
    try {
      setForm({ ...(await bookingFormAction()), prefill })
    } catch {
      toast.error("Could not open the booking form. Try again.")
    } finally {
      setLoading(false)
    }
  }

  const bookingForm = form && (
    <BookingFormDialog isOpen onClose={() => setForm(null)} {...form.lookups} timeZone={form.timeZone} prefill={form.prefill} />
  )

  return { openForm, loading, bookingForm }
}
