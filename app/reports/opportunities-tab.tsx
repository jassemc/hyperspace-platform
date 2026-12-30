import { Suspense } from "react"
import { opportunityTotals } from "@/app/community/opportunities/opportunity-meta"
import { opportunityStats } from "@/app/community/opportunities/stats"
import { opportunitiesNow } from "./now-figures"
import { ByInterestSection, ByMonthSection, BySourceSection, HowFastSection } from "./opportunity-sections"
import { CardSkeleton, NowCard, ReportCards } from "./report-card"
import type { ReportPeriod } from "./report-period"

export function OpportunitiesTab({ period }: Readonly<{ period: ReportPeriod }>) {
  return (
    <ReportCards>
      <Suspense fallback={<CardSkeleton wide />}><OpportunitiesNow /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><ByMonthSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><BySourceSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><ByInterestSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><HowFastSection period={period} /></Suspense>
    </ReportCards>
  )
}

async function OpportunitiesNow() {
  const stats = await opportunityStats(undefined, undefined, undefined, undefined, undefined)
  return <NowCard figures={opportunitiesNow(stats && opportunityTotals(stats))} />
}
