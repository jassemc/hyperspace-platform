import type { StatusTone } from "@/components/status-tag"
import type { BookingDto, BookingSource, BookingStatus } from "@/lib/service/HsService"

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
    pending: "Waiting",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    no_show: "No show",
}

export const BOOKING_STATUS_TONES: Record<BookingStatus, StatusTone> = {
    pending: "waiting",
    confirmed: "good",
    cancelled: "off",
    no_show: "bad",
}

export const BOOKING_STATUS_VALUES = Object.keys(BOOKING_STATUS_LABELS) as BookingStatus[]

export const BOOKING_STATUS_TABS = BOOKING_STATUS_VALUES.map((value) => ({
    value,
    label: BOOKING_STATUS_LABELS[value],
}))

/** How long a request holds its time from its last change. The API has the same in `slot-holding.util.ts`. */
export const REQUEST_HOLD_HOURS = 72

/** Whether nobody answered a request for so long that others can book its time. */
export const holdLapsed = ({ status, updatedAt }: Pick<BookingDto, "status" | "updatedAt">, now: Date = new Date()): boolean =>
    status === "pending" && now.getTime() - Date.parse(updatedAt) >= REQUEST_HOLD_HOURS * 3_600_000

/** The Bookings page also has one for what is confirmed and not over yet. */
export const BOOKING_PAGE_TABS = [
    BOOKING_STATUS_TABS[0],
    { value: "upcoming", label: "Upcoming" },
    ...BOOKING_STATUS_TABS.slice(1),
]

export const BOOKING_SOURCE_LABELS: Record<BookingSource, string> = {
    portal: "Member portal",
    staff: "Staff",
    public: "Website",
}

export const BOOKING_SOURCE_VALUES = Object.keys(
    BOOKING_SOURCE_LABELS
) as BookingSource[]
