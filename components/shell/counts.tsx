import { cache } from "react"
import { getListBookings, getListOpportunities } from "@/lib/service"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { cachedStats } from "@/lib/cached-stats"
import { pageResult } from "@/lib/search-params"

const ONE = { limit: 1, offset: 0, sort: "ASC" as const }

const totalOf = (page: unknown) => (page === null ? null : pageResult(page).total)

/** Bookings that match, counted now; null when they could not be counted. */
export const countBookings = async (query: Omit<Parameters<typeof getListBookings>[0], keyof typeof ONE>) =>
  totalOf(await loadOrNull("booking count", getListBookings({ ...query, ...ONE })))

/** Requests nobody has answered. */
export const pendingBookings = cache(() => countBookings({ status: "pending" }))

/**
 * The menu is on every page, so its numbers are kept for a minute and shared by
 * all staff. A change made here drops them at once, by the tag.
 */
const menuBookings = cachedStats<[minute: string], number | null>("stats:bookings", async (params) =>
  totalOf(await getListBookings({ ...ONE, status: "pending" }, params)),
)

/** New leads to write to; one whose booking waits for an answer is counted under Bookings. */
const menuLeads = cachedStats<[minute: string], number | null>("stats:opportunities", async (params) =>
  totalOf(await getListOpportunities({ ...ONE, stage: "new", awaitingBooking: false }, params)),
)

/** Part of the key: past its time, the cache would still hand out an old number once more. */
const thisMinute = () => `menu ${Math.floor(Date.now() / 60_000)}`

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
  return <Badge count={await menuBookings(thisMinute())} />
}

export async function NewLeadsBadge() {
  return <Badge count={await menuLeads(thisMinute())} />
}

/** All that waits in Operations, as one number while the section is closed. */
export async function OperationsBadge() {
  const minute = thisMinute()
  const [bookings, leads] = await Promise.all([menuBookings(minute), menuLeads(minute)])
  return <Badge count={(bookings ?? 0) + (leads ?? 0)} />
}

/** The light half of the Bookings heading. */
export async function BookingsToAnswer() {
  const count = await pendingBookings()
  return count ? <>{count} to answer</> : null
}
