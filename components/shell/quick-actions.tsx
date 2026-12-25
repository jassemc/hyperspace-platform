"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { bookingFormAction } from "./actions"

const AddCheckinForm = dynamic(() =>
  import("@/app/booking/checkins/add-checkin-form").then((m) => m.AddCheckinForm),
)
const BookingFormDialog = dynamic(() =>
  import("@/app/booking/bookings/booking-form-dialog").then((m) => m.BookingFormDialog),
)

/** The two things the desk starts most often, from any page. */
export function QuickActions({
  sky = false,
  stacked = false,
}: Readonly<{
  /** On the blue band. */
  sky?: boolean
  stacked?: boolean
}>) {
  const [checkingIn, setCheckingIn] = useState(false)
  const [form, setForm] = useState<Awaited<ReturnType<typeof bookingFormAction>> | null>(null)
  const [loading, setLoading] = useState(false)

  const newBooking = async () => {
    setLoading(true)
    try {
      setForm(await bookingFormAction())
    } catch {
      toast.error("Could not open the booking form. Try again.")
    } finally {
      setLoading(false)
    }
  }

  const variant = sky ? "sky" : "outline"
  return (
    <div className={cn("flex gap-2.5", stacked && "flex-col")}>
      <Button variant={variant} size="touch" onClick={() => setCheckingIn(true)}>
        Check someone in
      </Button>
      <Button variant={variant} size="touch" disabled={loading} onClick={newBooking}>
        {loading ? "Opening..." : "New booking"}
      </Button>
      {checkingIn && <AddCheckinForm isOpen onClose={() => setCheckingIn(false)} />}
      {form && (
        <BookingFormDialog isOpen onClose={() => setForm(null)} {...form.lookups} timeZone={form.timeZone} />
      )}
    </div>
  )
}
