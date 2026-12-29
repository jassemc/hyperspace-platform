import { BOOKING_STATUS_LABELS } from "@/app/booking/bookings/booking-status"
import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { apiString } from "@/lib/api-value"
import type { OpportunityDto } from "@/lib/service/HsService"
import { OPPORTUNITY_INTEREST_LABELS } from "./opportunity-meta"
import { differentContact } from "./request-contact"
import { formatRequestedDates } from "./requested-dates"

/** The name typed with the request, when it is not the one we know the customer by. */
export function RequestedAs({ opportunity }: Readonly<{ opportunity: OpportunityDto }>) {
  const { name } = differentContact(opportunity)
  return name && <span>Requested as {name}</span>
}

/** The space was taken when they asked, and free again soon. */
export const WAITING_LIST = "On the waiting list"

/** What was asked for: the plan, the room and the days, then the booking made with it. */
export function Wants({ opportunity }: Readonly<{ opportunity: OpportunityDto }>) {
  const { booking, interest, onWaitingList, requestedPlan, requestedResource } = opportunity
  // The days the visitor asked for: a trial day, a meeting, a whole stay.
  const dates = formatRequestedDates(apiString(opportunity.requestedDate), apiString(opportunity.requestedEndDate))
  const slot = booking && bookingWhen(booking, booking.timezone)
  // A cancelled or missed booking must not read like a live one.
  const live = booking?.status === "pending" || booking?.status === "confirmed"
  return (
    <>
      <p className="font-bold wrap-anywhere">{requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[interest] ?? interest}</p>
      <div className="text-sm text-muted-foreground">
        {requestedResource && <p>{requestedResource.name}</p>}
        {dates && <p>{dates}</p>}
        {onWaitingList && <p>{WAITING_LIST}</p>}
        {booking && slot && (
          <p>
            {booking.resourceName}, {slot.day}, {slot.time}
          </p>
        )}
        {booking && !live && <p className="text-destructive">Booking: {BOOKING_STATUS_LABELS[booking.status]}</p>}
      </div>
    </>
  )
}
