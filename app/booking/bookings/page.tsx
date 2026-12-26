import { Suspense } from "react"
import { AddBookingButton } from "./add-booking-button"
import { TableSkeleton } from "@/components/table-skeleton"
import { BookingTableSection } from "./table-section"
import { ViewToggle } from "./view-toggle"
import { BookingCalendarSection } from "./calendar-section"
import { CalendarSkeleton } from "@/components/booking/calendar/calendar-skeleton"
import { firstParam } from "@/lib/search-params"
import { primaryTimeZone } from "@/lib/locations"
import { bookingLookups } from "./lookups"
import { BookingsToAnswer } from "@/components/shell/counts"
import { ListHeader } from "@/components/list-page"

export default async function BookingsPage({
    searchParams,
}: Readonly<{ searchParams?: Promise<Record<string, string | string[] | undefined>> }>) {
    const resolvedSearchParams = await searchParams
    const isCalendar = firstParam(resolvedSearchParams?.view) === "calendar"
    const [timeZone, lookups] = await Promise.all([primaryTimeZone(), bookingLookups()])

    return (
        // Calendar mode is a viewport-fit column: the page itself never
        // scrolls (either axis) — the grid is the only scroll surface.
        // --shell-chrome is what the shell takes. The table scrolls with the page.
        <div
            className={
                isCalendar
                    ? "flex h-[calc(100dvh-var(--shell-chrome))] w-full flex-col overflow-hidden pt-6"
                    : "w-full pt-6 pb-8"
            }
        >
            <ListHeader title="Bookings" light={<Suspense fallback={null}><BookingsToAnswer /></Suspense>}>
                <ViewToggle />
                <AddBookingButton timeZone={timeZone} lookups={lookups} />
            </ListHeader>
            {isCalendar ? (
                <div className="flex min-h-0 flex-1 flex-col">
                    <Suspense fallback={<CalendarSkeleton />}>
                        <BookingCalendarSection
                            searchParams={resolvedSearchParams}
                            timeZone={timeZone}
                        />
                    </Suspense>
                </div>
            ) : (
                <Suspense fallback={<TableSkeleton />}>
                    <BookingTableSection searchParams={resolvedSearchParams} />
                </Suspense>
            )}
        </div>
    )
}
