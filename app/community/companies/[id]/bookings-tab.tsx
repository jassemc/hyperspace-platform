import { escalateAuthError } from "@/lib/auth/api-auth"
import { getBookingStats, getListBookings } from "@/lib/service"
import type { BookingDto, BookingSource, BookingStatsDto, BookingStatus, CompanyDetailsDto } from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  pageResult,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { primaryTimeZone } from "@/lib/locations"
import { BookingTable } from "@/app/booking/bookings/booking-table"
import { AddBookingButton } from "@/app/booking/bookings/add-booking-button"
import { BOOKING_SOURCE_VALUES, BOOKING_STATUS_VALUES } from "@/app/booking/bookings/booking-status"
import { bookingLookups, type BookingLookups } from "@/app/booking/bookings/lookups"
import { TabHeader } from "@/components/record/tab-header"

export async function BookingsTab({
  company,
  searchParams,
}: Readonly<{ company: CompanyDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const status = asEnum<BookingStatus>(firstParam(params.status), BOOKING_STATUS_VALUES)

  const source = asEnum<BookingSource>(firstParam(params.source), BOOKING_SOURCE_VALUES)
  const resourceId = firstParam(params.resourceId)
  const from = firstParam(params.from)
  const to = firstParam(params.to)
  const createdFrom = firstParam(params.createdFrom)
  const createdTo = firstParam(params.createdTo)
  // The counts follow every filter but the status, which they are for.
  const filters = { q, source, resourceId, from, to, createdFrom, createdTo, companyId: company.id }

  const empty: BookingLookups = { resources: [], members: [], companies: [] }
  const [response, stats, lookups, timeZone] = await Promise.all([
    getListBookings({ limit, offset, sort: "DESC", status, ...filters }).catch(
      (error) => {
        escalateAuthError(error)
        console.warn("Failed to load company bookings", error)
        return null
      }
    ),
    getBookingStats(filters).catch(() => null) as Promise<BookingStatsDto | null>,
    bookingLookups().catch(() => empty),
    primaryTimeZone().catch(() => "UTC"),
  ])
  const { results, total } = response ? pageResult<BookingDto>(response) : { results: null, total: 0 }

  return (
    <div className="w-full">
      <TabHeader title="Bookings" search="Find a title or note">
        <AddBookingButton lookups={lookups} timeZone={timeZone} defaultCompanyId={company.id} defaultCustomerName={company.name} />
      </TabHeader>
      <BookingTable
        data={results}
        totalCount={total}
        resources={lookups.resources}
        members={lookups.members}
        companies={lookups.companies}
        timeZone={timeZone}
        activeStatus={status}
        hideCustomer
        searchElsewhere
        stats={stats}
        activeSource={source}
        activeResourceId={resourceId}
        activeFrom={from}
        activeTo={to}
        activeCreatedFrom={createdFrom}
        activeCreatedTo={createdTo}
        defaultCompanyId={company.id} defaultCustomerName={company.name}
      />
    </div>
  )
}
