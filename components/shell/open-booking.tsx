"use client"

import { useRef, useState } from "react"
import dynamic from "next/dynamic"
import { PanelPending, PanelSheet } from "@/components/beside/panel-sheet"
import { useRecord } from "@/components/beside/use-record"
import { Skeleton } from "@/components/ui/skeleton"
import { loadBooking } from "@/app/booking/bookings/use-selected-booking"
import type { BookingDto } from "@/lib/service/HsService"

/** Waits inside the sheet: a wait that hides the sheet breaks its focus, and the "⋯" menu then closes at once. */
const BookingPanel = dynamic(() => import("@/app/booking/bookings/booking-panel").then((m) => m.BookingPanel), {
  loading: () => <Skeleton className="h-96 w-full rounded-xl" />,
})

/** Opens a booking over whatever page you are on. */
export function useOpenBooking({
  rows = null,
  version = rows,
  timeZone,
  onEdit,
}: Readonly<{
  /** The bookings on screen, which open without a request. */
  rows?: BookingDto[] | null
  /** New after every refresh of the page, when the open booking is read again. */
  version?: unknown
  timeZone: string
  onEdit?: (booking: BookingDto) => void
}>) {
  const [id, setId] = useState<string | null>(null)
  const opener = useRef<Element | null>(null)
  const { record, checking } = useRecord<BookingDto>({ id, rows, version, load: loadBooking })

  const openBooking = (next: string) => {
    opener.current = document.activeElement
    setId(next)
  }
  const close = () => {
    setId(null)
    requestAnimationFrame(() => {
      if (opener.current instanceof HTMLElement) opener.current.focus()
    })
  }

  const bookingSheet = id && (
    <PanelSheet noun="booking" state={record ? "ready" : record === null ? "failed" : "loading"} onClose={close}>
      {record ? (
        <BookingPanel
          key={record.id}
          booking={record}
          timeZone={timeZone}
          inSheet
          focusOnOpen
          checking={checking}
          onEdit={onEdit}
          onClose={close}
        />
      ) : (
        <PanelPending noun="booking" failed={record === null} inSheet onClose={close} />
      )}
    </PanelSheet>
  )

  return { openBooking, bookingSheet }
}
