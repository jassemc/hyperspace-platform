import type { BookingSource, BookingStatus } from "@/lib/service/HsService"

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
    pending: "Waiting",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    no_show: "No show",
}

export const BOOKING_STATUS_CLASSES: Record<BookingStatus, string> = {
    pending: "bg-waiting text-foreground",
    confirmed: "bg-tint text-foreground",
    cancelled: "bg-slate-200 text-foreground",
    no_show: "bg-slate-200 text-foreground",
}

export const BOOKING_STATUS_VALUES = Object.keys(BOOKING_STATUS_LABELS) as BookingStatus[]

export const BOOKING_STATUS_TABS = BOOKING_STATUS_VALUES.map((value) => ({
    value,
    label: BOOKING_STATUS_LABELS[value],
}))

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
