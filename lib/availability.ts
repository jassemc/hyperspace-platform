import type { AvailabilityDto, BookingStatus } from "@/lib/service/HsService"

/** A booking holding its slot, cut to the requested range. */
export interface BookedSlot {
  startsAt: string
  endsAt: string
  status: BookingStatus
  /** The room is out of use then, instead of booked. */
  blocked?: boolean
}

/** Left out by a backend older than the room booking rules. */
type RoomRule = "gaps" | "minNoticeHours" | "maxAdvanceDays"

/** The generated AvailabilityDto, with the taken slots always under `bookings`. */
export type Availability = Omit<AvailabilityDto, "busy" | "bookings" | RoomRule> & {
  bookings: BookedSlot[]
} & Partial<Pick<AvailabilityDto, RoomRule>>

/** What the backend sends: `bookings`, or `busy` from a backend older than its PR #104. */
type AvailabilityResponse = Omit<Availability, "bookings"> & {
  bookings?: BookedSlot[]
  busy?: BookedSlot[]
}

/**
 * Reads the taken slots under either name. With neither it throws, because an
 * empty list would show taken slots as free. Drop `busy` once the backend that
 * sends `bookings` is live everywhere.
 */
export function toAvailability(response: AvailabilityResponse): Availability {
  const bookings = response.bookings ?? response.busy
  if (!bookings) throw new Error("Availability response has no bookings list")
  return { ...response, bookings }
}
