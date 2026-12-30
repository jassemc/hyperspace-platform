import { Suspense } from "react"
import { CardSkeleton, ReportCards } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { CostsByCategorySection, CostsByMonthSection } from "./running-costs-section"

/** What came in against what running the space cost, and where that went. */
export function RunningCostsTab({ period }: Readonly<{ period: ReportPeriod }>) {
  return (
    <ReportCards>
      <Suspense fallback={<CardSkeleton wide />}><CostsByMonthSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><CostsByCategorySection period={period} /></Suspense>
    </ReportCards>
  )
}
