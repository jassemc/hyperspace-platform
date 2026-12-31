import { Suspense } from "react"
import { DaysToPaySection, LateInvoicesSection } from "./collection-section"
import { IncomeSection } from "./income-section"
import { IncomeSourcesSection } from "./income-sources-section"
import { MoneyNow } from "./money-now"
import { ReceivedSection } from "./received-section"
import { CardSkeleton, ReportCards } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { RevenueSection } from "./revenue-section"

/** Half cards come in pairs, so that none is left alone before a wide one. */
export function MoneyTab({ period }: Readonly<{ period: ReportPeriod }>) {
  return (
    <ReportCards>
      <Suspense fallback={<CardSkeleton wide />}><MoneyNow period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><ReceivedSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><IncomeSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><LateInvoicesSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><DaysToPaySection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><IncomeSourcesSection period={period} wide /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><RevenueSection period={period} /></Suspense>
    </ReportCards>
  )
}
