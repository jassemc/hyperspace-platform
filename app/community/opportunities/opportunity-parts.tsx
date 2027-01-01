import { BOOKING_STATUS_LABELS } from "@/app/booking/bookings/booking-status"
import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { longDate } from "@/components/record/account"
import { apiString } from "@/lib/api-value"
import { dayKey, formatTimeOfDay } from "@/lib/format"
import type { OpportunityDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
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

/** The kind of space asked for on the website, while staff have not chosen the desk. */
export const askedFor = ({ requestedResource, requestedResourceType }: Pick<OpportunityDto, "requestedResource" | "requestedResourceType">): string | null =>
  requestedResourceType && !requestedResource ? `Asked for: ${requestedResourceType.name}` : null

/** Until when the website counts the space as theirs. Null when it does not, or no longer. */
export function keptUntil({ heldUntil, closedAt }: Pick<OpportunityDto, "heldUntil" | "closedAt">, now: Date = new Date()): string | null {
  if (!heldUntil || closedAt || new Date(heldUntil) <= now) return null
  const day = longDate(dayKey(heldUntil, DEFAULT_TIMEZONE), dayKey(now.toISOString(), DEFAULT_TIMEZONE))
  return `Kept for them on the website until ${day}, ${formatTimeOfDay(heldUntil, DEFAULT_TIMEZONE)}`
}

/** What was asked for: the plan, the room and the days, then the booking made with it. */
export function Wants({ opportunity }: Readonly<{ opportunity: OpportunityDto }>) {
  const { booking, interest, onWaitingList, requestedPlan, requestedResource } = opportunity
  // The days the visitor asked for: a trial day, a meeting, a whole stay.
  const dates = formatRequestedDates(apiString(opportunity.requestedDate), apiString(opportunity.requestedEndDate))
  const asked = askedFor(opportunity)
  const slot = booking && bookingWhen(booking, booking.timezone)
  // A cancelled or missed booking must not read like a live one.
  const live = booking?.status === "pending" || booking?.status === "confirmed"
  return (
    <>
      <p className="font-bold wrap-anywhere">{requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[interest] ?? interest}</p>
      <div className="text-sm text-muted-foreground">
        {requestedResource && <p>{requestedResource.name}</p>}
        {asked && <p>{asked}</p>}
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
