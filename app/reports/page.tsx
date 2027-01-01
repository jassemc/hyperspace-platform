import type { Metadata } from "next"
import { Suspense } from "react"
import { PageTitle } from "@/components/page-title"
import { currentRole } from "@/lib/auth/role"
import { MoneyTab } from "./money-tab"
import { OpportunitiesTab } from "./opportunities-tab"
import { OverviewTab } from "./overview-tab"
import { PeopleTab } from "./people-tab"
import { PeriodPicker } from "./period-picker"
import { ReportNavigation } from "./report-navigation"
import { activeChoice, readPeriod, readTab, type ReportPeriod, type ReportTab } from "./report-period"
import { ReportTabs, TabSkeleton } from "./report-tabs"
import { reportToday } from "./report-today"
import { RunningCostsTab } from "./running-costs-tab"
import { SpaceTab } from "./space-tab"

export const metadata: Metadata = { title: "Reports" }

function OpenTab({ tab, period }: Readonly<{ tab: ReportTab; period: ReportPeriod }>) {
  switch (tab) {
    case "overview":
      return <OverviewTab period={period} />
    case "money":
      return <MoneyTab period={period} />
    case "running-costs":
      return <RunningCostsTab period={period} />
    case "people":
      return <PeopleTab period={period} />
    case "opportunities":
      return <OpportunitiesTab period={period} />
    case "space":
      return <SpaceTab period={period} />
  }
}

type Props = Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>

export default function ReportsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="w-full py-6">
          <div className="px-4 pt-4 pb-6">
            <PageTitle>Reports</PageTitle>
          </div>
          <TabSkeleton />
        </div>
      }
    >
      <Reports searchParams={searchParams} />
    </Suspense>
  )
}

async function Reports({ searchParams }: Props) {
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
