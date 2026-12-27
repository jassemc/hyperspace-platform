"use client"

import { RowOpener } from "@/components/row-link"
import type { ColumnDef } from "@tanstack/react-table"
import type { OpportunityDto } from "@/lib/service/HsService"
import { formatDate, formatPriceHt } from "@/lib/format"
import { apiNumber, apiString } from "@/lib/api-value"
import { cn } from "@/lib/utils"
import { OpportunityRowActions } from "./opportunity-row-actions"
import {
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_STAGE_CLASSES,
  OPPORTUNITY_STAGE_LABELS,
  opportunityValue,
} from "./opportunity-meta"
import { formatRequestedDates } from "./requested-dates"
import { differentContact } from "./request-contact"
import { BOOKING_STATUS_LABELS } from "@/app/booking/bookings/booking-status"
import { bookingWhen } from "@/app/booking/bookings/booking-when"

interface ColumnsProps {
  /** Where the opportunity opens beside the list. */
  hrefFor: (id: string) => string
  onDetails: (opportunity: OpportunityDto) => void
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
}

export const createColumns = ({
  hrefFor,
  onDetails,
  onEdit,
  onConvert,
}: ColumnsProps): ColumnDef<OpportunityDto>[] => [
  {
    id: "member",
    accessorFn: (opportunity) => opportunity.member?.fullName ?? "",
    header: "Customer",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const typedName = differentContact(row.original).name
      return (
        <div className="flex flex-col items-start text-base">
          <RowOpener id={row.original.id} href={hrefFor(row.original.id)} onOpen={() => onDetails(row.original)}>
            {row.original.member?.fullName || "Unnamed customer"}
          </RowOpener>
          {typedName && <span className="text-muted-foreground">Requested as {typedName}</span>}
        </div>
      )
    },
  },
  {
    id: "requested",
    header: "Wants",
    meta: { className: "whitespace-normal", stacked: "col-start-1 row-start-2 min-w-0" },
    cell: ({ row }) => {
      const { requestedPlan, requestedResource, booking, interest } = row.original
      // The days the visitor asked for: a trial day, a meeting, a whole stay.
      const requestedDates = formatRequestedDates(
        apiString(row.original.requestedDate),
        apiString(row.original.requestedEndDate)
      )
      const slot = booking && bookingWhen(booking, booking.timezone)
      // A cancelled or missed booking must not read like a live one.
      const live = booking?.status === "pending" || booking?.status === "confirmed"
      return (
        <div className="flex flex-col text-base">
          <span>{requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[interest] ?? interest}</span>
          {requestedResource && <span className="text-muted-foreground">{requestedResource.name}</span>}
          {requestedDates && <span className="text-muted-foreground">{requestedDates}</span>}
          {booking && slot && (
            <span className="text-muted-foreground">
              {booking.resourceName}, {slot.day}, {slot.time}
            </span>
          )}
          {booking && !live && (
            <span className="text-destructive">Booking: {BOOKING_STATUS_LABELS[booking.status]}</span>
          )}
        </div>
      )
    },
  },
  {
    id: "expectedValue",
    accessorFn: (opportunity) => apiNumber(opportunity.expectedValue) ?? 0,
    header: "Worth (HT)",
    meta: { className: "text-right", stacked: "col-start-1 row-start-3" },
    cell: ({ row }) => {
      // Shared with the panel, so the two cannot disagree.
      const { total } = opportunityValue(row.original)
      return (
        <span className={cn("text-base tabular-nums", total === null && "text-muted-foreground")}>
          {total === null ? "No price yet" : formatPriceHt(total)}
        </span>
      )
    },
  },
  {
    accessorKey: "stage",
    header: "Stage",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const { stage } = row.original
      return (
        <span className={cn("inline-block rounded-md px-2 py-0.5 text-base font-bold", OPPORTUNITY_STAGE_CLASSES[stage])}>
          {OPPORTUNITY_STAGE_LABELS[stage] ?? stage}
        </span>
      )
    },
  },
  {
    accessorKey: "createdAt",
    header: "Came in",
    meta: { stacked: "col-start-2 row-start-3 justify-self-end" },
    cell: ({ row }) => (
      <span className="text-base text-muted-foreground tabular-nums">{formatDate(row.original.createdAt)}</span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => (
      <OpportunityRowActions
        opportunity={row.original}
        onDetails={onDetails}
        onEdit={onEdit}
        onConvert={onConvert}
      />
    ),
  },
]
