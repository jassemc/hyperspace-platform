import type { Metadata } from "next"
import Link from "next/link"
import { Suspense, type ReactNode } from "react"
import { SectionTitle } from "@/app/today/section"
import { PageTitle } from "@/components/page-title"
import { Skeleton } from "@/components/ui/skeleton"
import { currentRole } from "@/lib/auth/role"
import { BookingCards } from "./booking-cards"
import { CollectionSection } from "./collection-section"
import { DayPassesSection } from "./day-passes-section"
import { IncomeSection } from "./income-section"
import { IncomeSourcesSection } from "./income-sources-section"
import { LeadCards } from "./lead-cards"
import { MemberCards } from "./member-cards"
import { MembershipCards } from "./membership-cards"
import { MembershipSection } from "./membership-section"
import { MovementSection } from "./movement-section"
import { OccupancySection } from "./occupancy-section"
import { OpenSpaceSection } from "./open-space-section"
import { OpportunitySections } from "./opportunity-sections"
import { Part } from "./part"
import { QuietMembersSection } from "./quiet-members-section"
import { ReceivedSection } from "./received-section"
import { lastSixMonths, monthYear } from "./report-range"
import { reportToday } from "./report-today"
import { RevenueSection } from "./revenue-section"
import { RoomTypesSection } from "./room-types-section"
import { RunningCostsSection } from "./running-costs-section"
import { TopRowTiles } from "./top-row-tiles"
import { TrialDaysSection } from "./trial-days-section"

export const metadata: Metadata = { title: "Reports" }

const Loading = () => (
  <div className="px-4">
    <Skeleton className="h-40 w-full" />
  </div>
)

const PARTS = {
  money: "Money",
  "running-costs": "Running costs",
  people: "People",
  opportunities: "Opportunities",
  space: "Space",
}

/** Cards need a name of their own only where their part holds more than one row of them. */
function Cards({ title, children }: Readonly<{ title?: string; children: ReactNode }>) {
  const Block = title ? "section" : "div"
  return (
    <Block>
      {title && (
        <div className="px-4 pb-3">
          <SectionTitle as="h3">{title}</SectionTitle>
        </div>
      )}
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </Block>
  )
}

export default async function ReportsPage() {
  const role = await currentRole()

  return (
    <div className="w-full py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-4 pt-4 pb-10">
        <PageTitle>Reports</PageTitle>
        {role === "admin" && (
          <Suspense fallback={null}>
            <ThisMonth />
          </Suspense>
        )}
      </div>
      {role === "admin" ? (
        <div className="space-y-14">
          <div className="space-y-5 px-4">
            <Suspense fallback={<Skeleton className="h-87 w-full sm:h-57 min-[68.75rem]:h-38" />}>
              <TopRowTiles />
            </Suspense>
            <nav aria-label="Parts of this page">
              <ul className="flex flex-wrap gap-x-2 gap-y-1">
                {Object.entries(PARTS).map(([id, title], index) => (
                  <li key={id} className="flex gap-x-2">
                    {index > 0 && <span aria-hidden="true">·</span>}
                    <Link href={`#${id}`} prefetch={false} className="underline underline-offset-3">
                      {title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <Part id="money" title={PARTS.money}>
            <Suspense fallback={<Loading />}>
              <ReceivedSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <IncomeSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <IncomeSourcesSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <CollectionSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <RevenueSection />
            </Suspense>
          </Part>
          <Part id="running-costs" title={PARTS["running-costs"]}>
            <Suspense fallback={<Loading />}>
              <RunningCostsSection />
            </Suspense>
          </Part>
          <Part id="people" title={PARTS.people}>
            <Cards>
              <MemberCards />
            </Cards>
            <Cards title="Memberships">
              <MembershipCards />
            </Cards>
            <Suspense fallback={<Loading />}>
              <MovementSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <QuietMembersSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <MembershipSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <TrialDaysSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <DayPassesSection />
            </Suspense>
          </Part>
          <Part id="opportunities" title={PARTS.opportunities}>
            <Cards>
              <LeadCards />
            </Cards>
            <Suspense fallback={<Loading />}>
              <OpportunitySections />
            </Suspense>
          </Part>
          <Part id="space" title={PARTS.space}>
            <Cards title="Bookings">
              <BookingCards />
            </Cards>
            <Suspense fallback={<Loading />}>
              <OpenSpaceSection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <OccupancySection />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <RoomTypesSection />
            </Suspense>
          </Part>
        </div>
      ) : (
        <p className="max-w-prose px-4 text-lg">
          {role === "staff"
            ? "Only admins can open Reports. Ask an admin if you need a figure from here."
            : "Your account could not be checked, so Reports stays closed. Reload to try again."}
        </p>
      )}
    </div>
  )
}

async function ThisMonth() {
  const { current } = lastSixMonths(await reportToday())
  return <p className="text-lg text-muted-foreground">{monthYear(current)} so far</p>
}
