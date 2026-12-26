"use client"

import type { MouseEvent } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { RowButton, RowLink } from "@/components/row-link"
import type { BookingDto } from "@/lib/service/HsService"
import { formatEnumLabel } from "@/lib/format"
import { cn } from "@/lib/utils"
import { bookingPrice } from "./booking-price"
import { BookingRowActions } from "./booking-row-actions"
import { BOOKING_STATUS_CLASSES, BOOKING_STATUS_LABELS } from "./booking-status"
import { bookingWhen } from "./booking-when"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
  onOpen: (booking: BookingDto) => void
  /** Where the booking opens beside the list. Without it, it opens over the page. */
  hrefFor?: (id: string) => string
  onEdit: (booking: BookingDto) => void
  timeZone: string
}

/** A new tab or window is the browser's to open. */
const opensElsewhere = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

export const createColumns = ({
  onOpen,
  hrefFor,
  onEdit,
  timeZone,
  hideCustomer = false,
}: ColumnsProps): ColumnDef<BookingDto>[] => [
  {
    id: "booking",
    header: hideCustomer ? "Room" : "Customer and room",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const booking = row.original
      const customer = booking.member?.fullName ?? booking.company?.name ?? "No customer"
      const [name, below] = hideCustomer
        ? [booking.resource.name, booking.title]
        : [customer, booking.resource.name]
      return (
        <div className="flex flex-col items-start text-base">
          {hrefFor ? (
            <RowLink
              href={hrefFor(booking.id)}
              data-booking={booking.id}
              onClick={(event) => {
                if (opensElsewhere(event)) return
                event.preventDefault()
                onOpen(booking)
              }}
            >
              {name}
            </RowLink>
          ) : (
            <RowButton onClick={() => onOpen(booking)}>{name}</RowButton>
          )}
          {below && <span className="text-muted-foreground">{below}</span>}
        </div>
      )
    },
  },
  {
    accessorKey: "startsAt",
    header: "When",
    meta: { stacked: "col-start-1 row-start-2" },
    cell: ({ row }) => {
      const { day, time } = bookingWhen(row.original, timeZone)
      return (
        <div className="flex flex-col text-base tabular-nums @max-2xl:flex-row @max-2xl:flex-wrap @max-2xl:gap-x-2">
          <span>{day}</span>
          <span className="text-muted-foreground @max-2xl:text-foreground">{time}</span>
        </div>
      )
    },
  },
  {
    id: "price",
    header: "Price (HT)",
    meta: { className: "text-right", stacked: "col-start-1 row-start-3" },
    cell: ({ row }) => {
      const { price, estimate } = bookingPrice(row.original)
      return (
        <div className="flex flex-col text-base tabular-nums @max-2xl:flex-row @max-2xl:gap-x-2">
          <span>{price}</span>
          {estimate && <span className="text-muted-foreground">Estimate</span>}
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const { status } = row.original
      return (
        <span className={cn("inline-block rounded-md px-2 py-0.5 text-base font-bold", BOOKING_STATUS_CLASSES[status])}>
          {BOOKING_STATUS_LABELS[status] ?? formatEnumLabel(status)}
        </span>
      )
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => (
      <BookingRowActions
        booking={row.original}
        onDetails={() => onOpen(row.original)}
        onEdit={() => onEdit(row.original)}
      />
    ),
  },
]
