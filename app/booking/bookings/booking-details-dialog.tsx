"use client"

import { useEffect, useState } from "react"
import { Dialog } from "@/components/ui/dialog"
import {
  DetailsBody,
  DetailsContent,
  DetailsFooter,
  DetailsHeader,
  Hero,
  HeroValue,
  Sep,
  StatusBadge,
  Thumb,
} from "@/components/details-dialog-parts"
import { ArrowRight, Clock, Users } from "lucide-react"
import type { BookingDto, ResourceDto } from "@/lib/service/HsService"
import {
  dayKey,
  formatDateTime,
  formatDayLabel,
  formatEnumLabel,
  formatTimeOfDay,
} from "@/lib/format"
import { getIconFromFontAwesome } from "@/lib/icon-utils"
import { BookingActions } from "./booking-actions"
import { BookingSections } from "./booking-sections"
import { getBookingDetailsAction, type BookingDetails } from "./actions"
import { BOOKING_SOURCE_LABELS, BOOKING_STATUS_CLASSES, BOOKING_STATUS_LABELS } from "./booking-status"

/** Minutes between two instants, rendered as "1h 30m". */
function duration(startsAt: string, endsAt: string): string {
  const minutes = Math.round(
    (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000
  )
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}m`
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

/** Type · seats, as the subtitle under the title. */
function RoomFacts({ resource }: Readonly<{ resource: ResourceDto }>) {
  return (
    <>
      <Sep />
      <span>{resource.resourceType?.name ?? "Resource"}</span>
      <Sep />
      <Users className="h-3 w-3" />
      <span className="tabular-nums">
        {resource.capacity} {resource.capacity === 1 ? "seat" : "seats"}
      </span>
    </>
  )
}

export function BookingDetailsDialog({
  booking,
  timeZone,
  open,
  onOpenChange,
  onEdit,
}: Readonly<{
  booking: BookingDto
  timeZone: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Renders an Edit button in the footer when provided. */
  onEdit?: () => void
}>) {
  // Room and credit ledger are loaded per open, not per mount: a table of
  // fifty rows must not fire a hundred requests for dialogs nobody opened.
  const [details, setDetails] = useState<BookingDetails | null>(null)
  useEffect(() => {
    if (!open) return
    let cancelled = false
    setDetails(null)
    getBookingDetailsAction(booking.id, booking.resource.id).then((d) => {
      if (!cancelled) setDetails(d)
    })
    return () => {
      cancelled = true
    }
  }, [open, booking.id, booking.resource.id])

  const roomName = booking.resource.name || "Room"
  const sameDay = dayKey(booking.startsAt, timeZone) === dayKey(booking.endsAt, timeZone)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DetailsContent>
        <DetailsHeader
          visual={
            <Thumb src={details?.resource?.imageUrl} name={roomName} loading={details === null} />
          }
          title={booking.title || "Untitled booking"}
          badges={
            <StatusBadge className={BOOKING_STATUS_CLASSES[booking.status]}>
              {BOOKING_STATUS_LABELS[booking.status] ?? formatEnumLabel(booking.status)}
            </StatusBadge>
          }
          description={
            <>
              <span className="font-medium text-foreground">
                {booking.resource.name || "Unknown resource"}
              </span>
              {details?.resource && <RoomFacts resource={details.resource} />}
              <Sep />
              <span>{BOOKING_SOURCE_LABELS[booking.source] ?? formatEnumLabel(booking.source)}</span>
            </>
          }
        >
          {details?.resource && details.resource.amenities.length > 0 && (
            <ul className="flex flex-wrap gap-1 pt-1">
              {details.resource.amenities.map((a) => {
                const Icon = getIconFromFontAwesome(a.icon)
                return (
                  <li
                    key={a.id}
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px]"
                  >
                    <Icon className="h-3 w-3 text-muted-foreground" />
                    {a.name}
                  </li>
                )
              })}
            </ul>
          )}
          {details?.error && <p className="text-xs text-destructive">{details.error}</p>}
        </DetailsHeader>

        <DetailsBody>
          {/* Schedule — the one thing every reader looks for first. */}
          {sameDay ? (
            <Hero eyebrow={formatDayLabel(booking.startsAt, timeZone)}>
              <HeroValue>
                {formatTimeOfDay(booking.startsAt, timeZone)}
                <ArrowRight className="h-5 w-5 text-muted-foreground" />
                {formatTimeOfDay(booking.endsAt, timeZone)}
                <span className="ml-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium">
                  <Clock className="h-3 w-3" />
                  {duration(booking.startsAt, booking.endsAt)}
                </span>
              </HeroValue>
            </Hero>
          ) : (
            <Hero
              hint={`to ${formatDateTime(booking.endsAt, timeZone)} · ${duration(booking.startsAt, booking.endsAt)}`}
            >
              <HeroValue className="text-lg">{formatDateTime(booking.startsAt, timeZone)}</HeroValue>
            </Hero>
          )}

          <BookingSections booking={booking} details={details} timeZone={timeZone} />
        </DetailsBody>

        <DetailsFooter>
          <BookingActions booking={booking} onEdit={onEdit} onDone={() => onOpenChange(false)} />
        </DetailsFooter>
      </DetailsContent>
    </Dialog>
  )
}
