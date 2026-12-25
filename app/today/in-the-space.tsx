import Link from "next/link"
import { CheckoutButton } from "@/app/booking/checkins/checkout-button"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { dayKey, formatTimeOfDay } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { pageResult } from "@/lib/search-params"
import { getListCheckins } from "@/lib/service"
import type { CheckinDto, EntitlementUsed } from "@/lib/service/HsService"
import { LOAD_FAILED, SectionTitle } from "./section"
import { dayMonth } from "./waiting"

const ENTITLEMENT_LABELS: Record<EntitlementUsed, string> = {
  access_24_7: "24/7 access",
  access_business_hours: "Business hours access",
  half_day_credit: "Half-day credit",
  visitor: "Visitor",
  trial: "Trial",
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase()

export async function InTheSpace() {
  const [timeZone, page] = await Promise.all([
    primaryTimeZone(),
    // The API cannot filter on open check-ins yet, so this reads the latest 100.
    loadOrNull("check-ins", getListCheckins({ limit: 100, offset: 0, sort: "DESC" })),
  ])

  if (!page) {
    return (
      <section>
        <SectionTitle>In the space</SectionTitle>
        <p className="pt-3 text-destructive">{LOAD_FAILED}</p>
      </section>
    )
  }

  const people = pageResult<CheckinDto>(page).results.filter((checkin) => !checkin.checkedOutAt)
  const today = dayKey(new Date().toISOString(), timeZone)
  const since = (at: string) =>
    dayKey(at, timeZone) === today
      ? formatTimeOfDay(at, timeZone)
      : `${dayMonth(dayKey(at, timeZone))}, ${formatTimeOfDay(at, timeZone)}`

  return (
    <section>
      <SectionTitle>
        {people.length === 0
          ? "Nobody is in the space"
          : `${people.length} ${people.length === 1 ? "person" : "people"} in the space`}
      </SectionTitle>
      <ul className="pt-2.5">
        {people.map((checkin) => {
          const name = checkin.member?.fullName || "Unknown member"
          return (
            <li key={checkin.id} className="flex items-center gap-3.5 py-2">
              <span
                aria-hidden="true"
                className="grid h-12.5 w-11 shrink-0 place-items-center bg-tint text-[0.9375rem] font-extrabold [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"
              >
                {initials(name)}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/community/members/${checkin.memberId}`} prefetch={false} className="font-bold hover:underline">
                  {name}
                </Link>
                <div className="text-muted-foreground">
                  {ENTITLEMENT_LABELS[checkin.entitlementUsed]}, since {since(checkin.checkedInAt)}
                </div>
              </div>
              <CheckoutButton checkinId={checkin.id} memberName={name} labelled />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
