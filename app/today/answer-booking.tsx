"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import { useBookingMutations } from "@/app/booking/bookings/use-booking-mutations"
import { useOpenBooking } from "@/components/shell/open-booking"
import { Button } from "@/components/ui/button"
import type { BookingDto } from "@/lib/service/HsService"
import { requestCustomer } from "./board"
import { RequestQuestion, type RequestAsk } from "./request-answer"
import { rowAction } from "./today-row"

interface Asked {
  booking: BookingDto
  asking: RequestAsk
}

const Requests = createContext<{ open: (id: string) => void; ask: (asked: Asked) => void }>({ open: () => {}, ask: () => {} })

/** Holds the open question or booking above the rows: a refresh, or the answer, removes the row. */
export function BookingAnswers({
  requests,
  timeZone,
  children,
}: Readonly<{ requests: BookingDto[] | null; timeZone: string; children: ReactNode }>) {
  const { openBooking, bookingSheet } = useOpenBooking({ rows: requests, timeZone })
  const [asked, setAsked] = useState<Asked | null>(null)
  return (
    <Requests.Provider value={{ open: openBooking, ask: setAsked }}>
      {children}
      {bookingSheet}
      {asked && <Question key={asked.booking.id} {...asked} onDone={() => setAsked(null)} />}
    </Requests.Provider>
  )
}

function Question({ booking, asking, onDone }: Readonly<Asked & { onDone: () => void }>) {
  const mutations = useBookingMutations(booking)
  return <RequestQuestion booking={booking} asking={asking} mutations={mutations} onDone={onDone} />
}

/** The customer, who opens the booking with all its details. */
export function RequestName({ booking }: Readonly<{ booking: BookingDto }>) {
  const { open } = useContext(Requests)
  return (
    <button type="button" onClick={() => open(booking.id)} className="text-left hover:underline">
      {requestCustomer(booking)}
    </button>
  )
}

/** A phone has room for one of them: there the booking itself, or the request above the list, can be declined. */
export function AnswerRequest({ booking }: Readonly<{ booking: BookingDto }>) {
  const { ask } = useContext(Requests)
  const label = `${requestCustomer(booking)}'s booking of ${booking.resource.name}`
  return (
    <>
      <Button
        {...rowAction}
        className="hidden px-2.5 text-sm font-semibold text-muted-foreground @lg:inline-flex"
        onClick={() => ask({ booking, asking: "decline" })}
        aria-label={`Decline ${label}`}
      >
        Decline
      </Button>
      <Button {...rowAction} onClick={() => ask({ booking, asking: "confirm" })} aria-label={`Confirm ${label}`}>
        Confirm
      </Button>
    </>
  )
}
