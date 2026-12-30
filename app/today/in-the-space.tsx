import Link from "next/link"
import { CheckoutButton } from "@/app/booking/checkins/checkout-button"
import { PersonHexagon } from "@/components/hexagon"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { rangeFor } from "@/components/booking/calendar/types"
import { businessToday, dayKey, formatTimeOfDay } from "@/lib/format"
import { primaryLocation } from "@/lib/locations"
import { pageResult } from "@/lib/search-params"
import { getListCheckins, getOccupancy } from "@/lib/service"
import type { CheckinDto, EntitlementUsed, OccupancyBucketDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { dayHours } from "./day-hours"
import { HoursChart } from "./hours-chart"
import { LOAD_FAILED, SectionTitle } from "./section"
import { dayMonth } from "./waiting"

const ENTITLEMENT_LABELS: Record<EntitlementUsed, string> = {
  access_24_7: "24/7 access",
  access_business_hours: "Business hours access",
  half_day_credit: "Half-day credit",
  visitor: "Visitor",
  trial: "Trial",
}

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const

export async function InTheSpace() {
  const location = await primaryLocation()
  const timeZone = location?.timezone ?? DEFAULT_TIMEZONE
  const date = businessToday(timeZone)
  const [page, buckets] = await Promise.all([
    loadOrNull("check-ins", getListCheckins({ limit: 100, offset: 0, sort: "DESC", open: true })),
    // Documented as one hour, but it answers with all of them, oldest first.
    loadOrNull(
      "people by hour",
      getOccupancy({ ...rangeFor({ view: "day", date }, timeZone), granularity: "hour", locationId: location?.id }) as Promise<unknown> as Promise<
        OccupancyBucketDto[]
      >,
    ),
  ])

  if (!page) {
    return (
      <section>
        <SectionTitle>In the space</SectionTitle>
        <p className="pt-3 text-destructive">{LOAD_FAILED}</p>
      </section>
    )
  }

  const { results: people, total } = pageResult<CheckinDto>(page)
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]
  const hours = dayHours(buckets ?? [], { date, timeZone, windows: location?.openingHours?.[weekday] ?? [] }, Date.now())
  const since = (at: string) =>
    dayKey(at, timeZone) === date
      ? formatTimeOfDay(at, timeZone)
      : `${dayMonth(dayKey(at, timeZone))}, ${formatTimeOfDay(at, timeZone)}`

  return (
    <section>
      <SectionTitle>
        {total === 0
          ? "Nobody is in the space"
          : `${total} ${total === 1 ? "person" : "people"} in the space`}
      </SectionTitle>
      {hours.length > 0 && <HoursChart hours={hours} seats={buckets?.[0]?.capacity ?? 0} />}
      {!buckets && <p className="pt-3 text-destructive">Could not load how full it was today. Reload to try again.</p>}
      <ul className="pt-2.5">
        {people.map((checkin) => {
          const name = checkin.member?.fullName || "Unknown person"
          return (
            <li key={checkin.id} className="flex items-center gap-3.5 py-2">
              <PersonHexagon name={name} />
              <div className="min-w-0 flex-1">
                <Link href={`/community/members/${checkin.memberId}`} prefetch={false} className="font-bold hover:underline">
                  {name}
                </Link>
                <div className="text-muted-foreground">
                  {ENTITLEMENT_LABELS[checkin.entitlementUsed]}, since {since(checkin.checkedInAt)}
                </div>
              </div>
              <CheckoutButton visit={{ id: checkin.id, checkedInAt: checkin.checkedInAt, memberName: name }} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
