"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Button } from "@/components/ui/button"
import { useBookingForm } from "./booking-form"

const AddCheckinForm = dynamic(() =>
  import("@/app/booking/checkins/add-checkin-form").then((m) => m.AddCheckinForm),
)

/** The two things the desk starts most often, from any page. */
export function QuickActions({
  tone = "plain",
}: Readonly<{
  /** "sky" sits on the blue band; "phone" fills the width and leads with checking in. */
  tone?: "plain" | "sky" | "phone"
}>) {
  const [checkingIn, setCheckingIn] = useState(false)
  const { openForm, loading, bookingForm } = useBookingForm()

  const variant = tone === "sky" ? "sky" : "outline"
  const grow = tone === "phone" ? "flex-1" : undefined
  return (
    <div className="flex flex-wrap gap-2.5">
      <Button variant={tone === "phone" ? "default" : variant} size="touch" className={grow} onClick={() => setCheckingIn(true)}>
        Check someone in
      </Button>
      <Button variant={variant} size="touch" className={grow} disabled={loading} onClick={openForm}>
        {loading ? "Opening..." : "New booking"}
      </Button>
      {checkingIn && <AddCheckinForm isOpen onClose={() => setCheckingIn(false)} />}
      {bookingForm}
    </div>
  )
}
