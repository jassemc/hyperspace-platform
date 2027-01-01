"use client"

import { StatusTag } from "@/components/status-tag"
import type { ColumnDef } from "@tanstack/react-table"
import { RowButton, RowOpener } from "@/components/row-link"
import type { BookingDto } from "@/lib/service/HsService"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { formatEnumLabel, formatTtcAmount } from "@/lib/format"
import { bookingPrice } from "./booking-price"
import { BookingRowActions } from "./booking-row-actions"
import { BOOKING_STATUS_TONES, BOOKING_STATUS_LABELS } from "./booking-status"
import { bookingWhen } from "./booking-when"
import { HoldLapsed } from "./hold-lapsed"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
  onOpen: (booking: BookingDto) => void
  /** Where the booking opens beside the list. Without it, it opens over the page. */
  hrefFor?: (id: string) => string
  onEdit: (booking: BookingDto) => void
  timeZone: string
}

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
            <RowOpener id={booking.id} href={hrefFor(booking.id)} onOpen={() => onOpen(booking)}>
              {name}
            </RowOpener>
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
    header: "Price",
    meta: { className: "text-right", stacked: "col-start-1 row-start-3" },
    cell: ({ row }) => {
      const { price, ht, estimate } = bookingPrice(row.original)
      return (
        <div className="flex flex-col text-base tabular-nums @max-2xl:flex-row @max-2xl:gap-x-2">
          <span>{price}</span>
          {ht && <span className="text-sm text-muted-foreground">{ht}</span>}
          {estimate && <span className="text-muted-foreground">Estimate</span>}
        </div>
      )
    },
  },
  {
    accessorKey: "unpaidTtc",
    header: "Unpaid (TTC)",
    meta: { className: "text-right @2xl:pr-8", stacked: "col-start-2 row-start-3 justify-self-end" },
    cell: ({ row }) => {
      const { unpaidTtc } = row.original
      // Nothing to pay and paid look the same here: the price says which.
      if (!unpaidTtc) return <NoValue />
      return (
        <span className="text-base font-bold tabular-nums">
          <StackedLabel>Unpaid</StackedLabel>
          {formatTtcAmount(unpaidTtc)}
          <span className="hidden @max-2xl:inline"> TTC</span>
        </span>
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
        <span className="flex flex-col items-start gap-1 text-muted-foreground @max-2xl:items-end">
          <StatusTag tone={BOOKING_STATUS_TONES[status] ?? "off"}>
            {BOOKING_STATUS_LABELS[status] ?? formatEnumLabel(status)}
          </StatusTag>
          <HoldLapsed booking={row.original} />
        </span>
      )
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => (
      <BookingRowActions booking={row.original} onEdit={() => onEdit(row.original)} />
    ),
  },
]
