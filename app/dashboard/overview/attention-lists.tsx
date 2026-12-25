import {
  getListBookings,
  getListCharges,
  getListCheckins,
  getListMemberships,
} from "@/lib/service"
import type {
  BookingDto,
  ChargeDto,
  CheckinDto,
  MembershipDto,
} from "@/lib/service/HsService"
import { pageResult } from "@/lib/search-params"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import {
  formatCalendarDate,
  formatDateTime,
  formatPriceHt,
  formatRelativeTime,
  formatTimeOfDay,
} from "@/lib/format"
import { SummaryTable } from "@/components/summary-table"
import { primaryTimeZone } from "@/lib/locations"
import { expiringBefore } from "./figures"

const LOAD_FAILED = "Could not load this list. Reload to try again."
const ROWS_SHOWN = 10

const errorFor = (loaded: unknown) => (loaded === null ? LOAD_FAILED : null)

/** The things a staff member would act on first thing in the morning. */
export async function AttentionLists() {
  const timeZone = await primaryTimeZone()

  const [checkinPage, bookingPage, uninvoiced, memberships] = await Promise.all([
    loadOrNull("check-ins", getListCheckins({ limit: 100, offset: 0, sort: "DESC" })),
    // #87 (O-01): newest request first, the Monday-morning reading.
    loadOrNull(
      "pending bookings",
      getListBookings({
        limit: ROWS_SHOWN,
        offset: 0,
        sort: "DESC",
        sortBy: "createdAt",
        status: "pending",
      })
    ),
    loadOrNull(
      "uninvoiced charges",
      allPages<ChargeDto>((page) => getListCharges({ ...page, sort: "DESC", uninvoiced: true }))
    ),
    // Not the analytics endpoint: it is admin-only, and staff read its
    // refusal as "nothing expiring".
    loadOrNull(
      "expiring memberships",
      allPages<MembershipDto>((page) =>
        getListMemberships({
          ...page,
          sort: "ASC",
          status: "active",
          expiringBefore: expiringBefore(timeZone),
        })
      )
    ),
  ])

  const onSite = (checkinPage ? pageResult<CheckinDto>(checkinPage).results : []).filter(
    (checkin) => !checkin.checkedOutAt
  )
  const pending = pageResult<BookingDto>(bookingPage)
  // The API orders memberships by creation; this list is about the end date.
  const expiring = (memberships ?? []).toSorted((a, b) =>
    (a.endsAt ?? "").localeCompare(b.endsAt ?? "")
  )

  return (
    <div className="space-y-8">
      <SummaryTable
        title="On site now"
        subtitle={
          checkinPage ? `${onSite.length} open check-in${onSite.length === 1 ? "" : "s"}` : undefined
        }
        error={errorFor(checkinPage)}
        emptyMessage="Nobody is checked in right now."
        headers={["Member", "Since", "Entitlement"]}
        rows={onSite
          .slice(0, ROWS_SHOWN)
          .map((checkin) => [
            // #85 (O-02): the name travels on the check-in now. The
            // lookup this replaces was built from `members?limit=100`,
            // so the person who walked in a minute ago — the whole
            // point of this list — read as "Unknown member".
            checkin.member?.fullName || "Unknown member",
            formatTimeOfDay(checkin.checkedInAt, timeZone),
            checkin.entitlementUsed,
          ])}
      />

      <SummaryTable
        title="Bookings awaiting confirmation"
        subtitle={pending.total > 0 ? `${pending.total} to review` : undefined}
        error={errorFor(bookingPage)}
        emptyMessage="No bookings are waiting."
        headers={["Booking", "Resource", "Requested", "Starts"]}
        rows={pending.results.map((booking) => [
          booking.title || "Untitled booking",
          booking.resource.name || "Unknown resource",
          formatRelativeTime(booking.createdAt),
          formatDateTime(booking.startsAt, timeZone),
        ])}
      />

      <SummaryTable
        title="Memberships expiring within 30 days"
        subtitle={expiring.length > 0 ? `${expiring.length} ending` : undefined}
        error={errorFor(memberships)}
        emptyMessage="Nothing expiring in the next 30 days."
        headers={["Plan", "Customer", "Ends"]}
        rows={expiring.slice(0, ROWS_SHOWN).map((membership) => [
          membership.name,
          membership.member?.fullName || membership.company?.name || "Unnamed customer",
          formatCalendarDate(membership.endsAt),
        ])}
      />

      <SummaryTable
        title="Uninvoiced charges"
        subtitle={
          uninvoiced?.length
            ? `${formatPriceHt(uninvoiced.reduce((sum, charge) => sum + charge.amountHt, 0))} ready to bill`
            : undefined
        }
        error={errorFor(uninvoiced)}
        emptyMessage="Every charge is on an invoice."
        headers={["Description", "Kind", "Amount"]}
        rows={(uninvoiced ?? [])
          .slice(0, ROWS_SHOWN)
          .map((charge) => [charge.description, charge.kind, formatPriceHt(charge.amountHt)])}
      />
    </div>
  )
}
