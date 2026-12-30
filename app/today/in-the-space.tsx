import Link from "next/link"
import { CheckoutButton } from "@/app/booking/checkins/checkout-button"
import { PersonHexagon } from "@/components/hexagon"
import { seats as seatWords } from "@/components/booking/calendar/seats"
import { dayKey, formatTimeOfDay } from "@/lib/format"
import { pageResult } from "@/lib/search-params"
import type { CheckinDto, EntitlementUsed } from "@/lib/service/HsService"
import { dayHours } from "./day-hours"
import { HoursChart } from "./hours-chart"
import { LOAD_FAILED, SectionTitle } from "./section"
import { loadDay, loadOccupancy, loadOpenCheckins } from "./today-data"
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
  const [{ location, timeZone, date }, page, buckets] = await Promise.all([loadDay(), loadOpenCheckins(), loadOccupancy()])

  if (!page) {
    return (
      <section id="in-the-space">
        <SectionTitle>In the space</SectionTitle>
        <p className="pt-3 text-destructive">{LOAD_FAILED}</p>
      </section>
    )
  }

  const { results: people, total } = pageResult<CheckinDto>(page)
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]
  const hours = dayHours(buckets ?? [], { date, timeZone, windows: location?.openingHours?.[weekday] ?? [] }, Date.now())
  const seats = buckets?.[0]?.capacity ?? 0
  const since = (at: string) =>
    dayKey(at, timeZone) === date
      ? formatTimeOfDay(at, timeZone)
      : `${dayMonth(dayKey(at, timeZone))}, ${formatTimeOfDay(at, timeZone)}`

  return (
    <section id="in-the-space">
      <SectionTitle>
        {total === 0
          ? "Nobody is in the space"
          : `${total} ${total === 1 ? "person" : "people"} in the space`}
        {seats > 0 && ` · ${seatWords(seats)}`}
      </SectionTitle>
      {hours.length > 0 && <HoursChart hours={hours} seats={seats} />}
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
                {checkin.overdueInvoiceId && (
                  <Link
                    href={`/billing/invoices/${checkin.overdueInvoiceId}`}
                    prefetch={false}
                    className="font-semibold text-destructive underline underline-offset-3"
                  >
                    invoice overdue
                  </Link>
                )}
              </div>
              <CheckoutButton visit={{ id: checkin.id, checkedInAt: checkin.checkedInAt, memberName: name }} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
