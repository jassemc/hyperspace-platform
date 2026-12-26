import { cache } from "react"
import { getListBookings, getListOpportunities } from "@/lib/service"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { pageResult } from "@/lib/search-params"

const ONE = { limit: 1, offset: 0, sort: "ASC" as const }

const totalOf = (page: unknown) => (page === null ? null : pageResult(page).total)

/** Requests nobody has answered; null when they could not be counted. */
export const pendingBookings = cache(async () =>
  totalOf(await loadOrNull("pending booking count", getListBookings({ ...ONE, status: "pending" }))),
)

/** New leads to write to; one whose booking waits for an answer is counted under Bookings. */
const newLeads = cache(async () =>
  totalOf(await loadOrNull("new opportunity count", getListOpportunities({ ...ONE, stage: "new", awaitingBooking: false }))),
)

function Badge({ count }: Readonly<{ count: number | null }>) {
  if (!count) return null
  return (
    <span className="min-w-6 rounded-md bg-waiting px-1.5 py-px text-center text-sm font-bold">
      {count}
      <span className="sr-only"> waiting</span>
    </span>
  )
}

export async function PendingBookingsBadge() {
  return <Badge count={await pendingBookings()} />
}

export async function NewLeadsBadge() {
  return <Badge count={await newLeads()} />
}

/** The light half of the Bookings heading. */
export async function BookingsToAnswer() {
  const count = await pendingBookings()
  return count ? <>{count} to answer</> : null
}
