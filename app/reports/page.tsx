import type { Metadata } from "next"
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
import { PeriodPicker } from "./period-picker"
import { QuietMembersSection } from "./quiet-members-section"
import { ReceivedSection } from "./received-section"
import { ReportNavigation } from "./report-navigation"
import { activeChoice, readPeriod, readTab, type ReportPeriod, type ReportTab } from "./report-period"
import { ReportTabs, TabSkeleton } from "./report-tabs"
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

/** Each block on its own, so that a slow one does not hold back the others. */
function Block({ title, children }: Readonly<{ title?: string; children: ReactNode }>) {
  return (
    <div>
      {title && (
        <div className="px-4 pb-3">
          <SectionTitle as="h3">{title}</SectionTitle>
        </div>
      )}
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </div>
  )
}

function OpenTab({ tab, period }: Readonly<{ tab: ReportTab; period: ReportPeriod }>) {
  switch (tab) {
    case "overview":
      return (
        <div className="px-4">
          <TopRowTiles period={period} />
        </div>
      )
    case "money":
      return (
        <>
          <Block><ReceivedSection /></Block>
          <Block><IncomeSection /></Block>
          <Block><IncomeSourcesSection /></Block>
          <Block><CollectionSection /></Block>
          <Block><RevenueSection /></Block>
        </>
      )
    case "running-costs":
      return <Block><RunningCostsSection /></Block>
    case "people":
      return (
        <>
          <Block><MemberCards /></Block>
          <Block title="Memberships"><MembershipCards /></Block>
          <Block><MovementSection /></Block>
          <Block><QuietMembersSection /></Block>
          <Block><MembershipSection /></Block>
          <Block><TrialDaysSection /></Block>
          <Block><DayPassesSection /></Block>
        </>
      )
    case "opportunities":
      return (
        <>
          <Block><LeadCards /></Block>
          <Block><OpportunitySections /></Block>
        </>
      )
    case "space":
      return (
        <>
          <Block title="Bookings"><BookingCards /></Block>
          <Block><OpenSpaceSection /></Block>
          <Block><OccupancySection /></Block>
          <Block><RoomTypesSection /></Block>
        </>
      )
  }
}

export default async function ReportsPage({
  searchParams,
}: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const role = await currentRole()
  if (role !== "admin") {
    return (
      <div className="w-full py-6">
        <div className="px-4 pt-4 pb-10">
          <PageTitle>Reports</PageTitle>
        </div>
        <p className="max-w-prose px-4 text-lg">
          {role === "staff"
            ? "Only admins can open Reports. Ask an admin if you need a figure from here."
            : "Your account could not be checked, so Reports stays closed. Reload to try again."}
        </p>
      </div>
    )
  }

  const [params, today] = await Promise.all([searchParams, reportToday()])
  const tab = readTab(params.tab)
  const period = readPeriod(params.from, params.to, today)
  const { fromMonth, toMonth, current } = period

  return (
    <div className="w-full py-6">
      <ReportNavigation>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 pt-4 pb-6">
          <PageTitle>Reports</PageTitle>
          <PeriodPicker fromMonth={fromMonth} toMonth={toMonth} current={current} active={activeChoice(period, today)} />
        </div>
        <ReportTabs activeTab={tab}>
          {/* The key brings the grey cards back for a link followed inside the page. */}
          <Suspense key={`${tab} ${fromMonth} ${toMonth}`} fallback={<TabSkeleton />}>
            <div className="space-y-10 pt-2">
              <OpenTab tab={tab} period={period} />
            </div>
          </Suspense>
        </ReportTabs>
      </ReportNavigation>
    </div>
  )
}
