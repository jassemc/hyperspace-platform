"use client"

import { createContext, useContext, useState, useTransition, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"
import { arrivalAction } from "@/app/booking/bookings/actions"
import { bookingMessage } from "@/app/booking/bookings/booking-rules"
import { useOpenBooking } from "@/components/shell/open-booking"
import { Button } from "@/components/ui/button"
import type { ExpectedCheckIn } from "@/lib/service/HsService"

const AddCheckinForm = dynamic(() =>
  import("@/app/booking/checkins/add-checkin-form").then((m) => m.AddCheckinForm),
)

const action = { variant: "outline", size: "touch", className: "max-md:flex-1" } as const

interface Visitor {
  memberId: string
  name: string
  basis: ExpectedCheckIn
}

const Open = createContext<{ checkIn: (visitor: Visitor) => void; booking: (id: string) => void }>({
  checkIn: () => {},
  booking: () => {},
})

/** Holds what a row opens above the rows: a refresh can remove the row. */
export function ExpectedForms({
  timeZone,
  version,
  children,
}: Readonly<{ timeZone: string; version: unknown; children: ReactNode }>) {
  const [visitor, setVisitor] = useState<Visitor | null>(null)
  const { openBooking, bookingSheet } = useOpenBooking({ version, timeZone })

  return (
    <Open.Provider value={{ checkIn: setVisitor, booking: openBooking }}>
      {children}
      {bookingSheet}
      {visitor && (
        <AddCheckinForm
          isOpen
          onClose={() => setVisitor(null)}
          defaultMemberId={visitor.memberId}
          defaultMemberName={visitor.name}
          defaultBasis={visitor.basis}
        />
      )}
    </Open.Provider>
  )
}

export function OpenBooking({ id, children }: Readonly<{ id: string; children: ReactNode }>) {
  const open = useContext(Open)
  return (
    <button type="button" onClick={() => open.booking(id)} className="text-left underline underline-offset-3">
      {children}
    </button>
  )
}

export function CheckIn({ visitor }: Readonly<{ visitor: Visitor }>) {
  const open = useContext(Open)
  return (
    <Button {...action} onClick={() => open.checkIn(visitor)} aria-label={`Check in ${visitor.name}`}>
      Check in
    </Button>
  )
}

export function MarkArrived({ bookingId, name }: Readonly<{ bookingId: string; name: string }>) {
  const [pending, startTransition] = useTransition()

  const mark = () =>
    startTransition(async () => {
      const formData = new FormData()
      formData.set("id", bookingId)
      formData.set("arrived", "yes")
      try {
        // The action redraws Today, so the row and the board follow by themselves.
        const result = await arrivalAction({}, formData)
        if (result.success) toast.success(`${name} is marked as arrived`)
        else toast.error(bookingMessage("arrival", result, "Failed to mark as arrived"))
      } catch {
        toast.error("No answer came back. Check the list before you try again.")
      }
    })

  return (
    <Button {...action} disabled={pending} onClick={mark} aria-label={`Mark arrived: ${name}`}>
      Mark arrived
    </Button>
  )
}
