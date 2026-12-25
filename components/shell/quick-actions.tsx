"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { bookingFormAction } from "./actions"

const AddCheckinForm = dynamic(() =>
  import("@/app/booking/checkins/add-checkin-form").then((m) => m.AddCheckinForm),
)
const BookingFormDialog = dynamic(() =>
  import("@/app/booking/bookings/booking-form-dialog").then((m) => m.BookingFormDialog),
)

/** The two things the desk starts most often, from any page. */
export function QuickActions({
  tone = "plain",
}: Readonly<{
  /** "sky" sits on the blue band; "phone" fills the width and leads with checking in. */
  tone?: "plain" | "sky" | "phone"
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

  const variant = tone === "sky" ? "sky" : "outline"
  const grow = tone === "phone" ? "flex-1" : undefined
  return (
    <div className="flex flex-wrap gap-2.5">
      <Button variant={tone === "phone" ? "default" : variant} size="touch" className={grow} onClick={() => setCheckingIn(true)}>
        Check someone in
      </Button>
      <Button variant={variant} size="touch" className={grow} disabled={loading} onClick={newBooking}>
        {loading ? "Opening..." : "New booking"}
      </Button>
      {checkingIn && <AddCheckinForm isOpen onClose={() => setCheckingIn(false)} />}
      {form && (
        <BookingFormDialog isOpen onClose={() => setForm(null)} {...form.lookups} timeZone={form.timeZone} />
      )}
    </div>
  )
}
