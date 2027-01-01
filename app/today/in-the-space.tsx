import Link from "next/link"
import { CheckoutButton } from "@/app/booking/checkins/checkout-button"
import { NoLocation } from "@/components/no-location"
import { seats as seatWords } from "@/components/booking/calendar/seats"
import { dayKey, formatTimeOfDay } from "@/lib/format"
import { isAdmin } from "@/lib/auth/role"
import { noLocationYet } from "@/lib/locations"
import { pageResult } from "@/lib/search-params"
import type { CheckinDto, EntitlementUsed } from "@/lib/service/HsService"
import { dayHours } from "./day-hours"
import { HoursChart } from "./hours-chart"
import { RecordSection } from "@/components/record/record-section"
import { LOAD_FAILED } from "./section"
import { loadDay, loadOccupancy, loadOpenCheckins } from "./today-data"
import { rowAction, TodayRow } from "./today-row"
import { dayMonth } from "./waiting"

const ENTITLEMENT_LABELS: Record<EntitlementUsed, string> = {
  access_24_7: "24/7 access",
  access_business_hours: "Business hours",
  half_day_credit: "Half-day credit",
  visitor: "Visitor",
  trial: "Trial",
}

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const

/** Why there is no chart: the API cannot tell how full a space is without a location. */
async function NoHours() {
  if (!(await noLocationYet())) {
    return <p className="py-2 text-destructive">Could not load how full it was today. Reload to try again.</p>
  }
  return <NoLocation canAdd={await isAdmin()} />
}

export async function InTheSpace() {
  const [{ location, timeZone, date }, page, buckets] = await Promise.all([loadDay(), loadOpenCheckins(), loadOccupancy()])

  if (!page) {
    return (
      <RecordSection id="in-the-space" title="In the space">
        <p className="py-2 text-destructive">{LOAD_FAILED}</p>
      </RecordSection>
    )
  }

  const { results: people, total } = pageResult<CheckinDto>(page)
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]
  const hours = dayHours(buckets ?? [], { date, timeZone, windows: location?.openingHours?.[weekday] ?? [] }, Date.now())
  const seats = buckets?.[0]?.capacity ?? 0
  const since = (at: string) =>
    dayKey(at, timeZone) === date
      ? `since ${formatTimeOfDay(at, timeZone)}`
      : `since ${dayMonth(dayKey(at, timeZone))}, ${formatTimeOfDay(at, timeZone)}`

  return (
    <RecordSection
      id="in-the-space"
      title={`${total === 0 ? "Nobody is in the space" : `${total} ${total === 1 ? "person" : "people"} in the space`}${
        seats > 0 ? ` · ${seatWords(seats)}` : ""
      }`}
    >
      {hours.length > 0 && <HoursChart hours={hours} seats={seats} />}
      {!buckets && <NoHours />}
      <ul className="@container">
        {people.map((checkin) => {
          const name = checkin.member?.fullName || "Unknown person"
          return (
            <TodayRow
              key={checkin.id}
              name={name}
              title={
                <Link href={`/community/members/${checkin.memberId}`} prefetch={false} className="hover:underline">
                  {name}
                </Link>
              }
              detail={
                <>
                  {ENTITLEMENT_LABELS[checkin.entitlementUsed]} · {since(checkin.checkedInAt)}
                  {checkin.overdueInvoiceId && (
                    <>
                      {" · "}
                      <Link
                        href={`/billing/invoices/${checkin.overdueInvoiceId}`}
                        prefetch={false}
                        className="font-semibold text-destructive underline underline-offset-3"
                      >
                        invoice overdue
                      </Link>
                    </>
                  )}
                </>
              }
              action={<CheckoutButton visit={{ id: checkin.id, checkedInAt: checkin.checkedInAt, memberName: name }} look={rowAction} />}
            />
          )
        })}
      </ul>
    </RecordSection>
  )
}
