import { Suspense } from "react"
import { opportunityTotals } from "@/app/community/opportunities/opportunity-meta"
import { opportunityStats } from "@/app/community/opportunities/stats"
import {
  collectionFigures,
  dayPassFigures,
  incomeFigures,
  movementFigures,
  openSpaceFigures,
  opportunityFigures,
  quietMemberFigures,
  receivedFigures,
  runningCostFigures,
} from "./figures"
import { MovementSection } from "./movement-section"
import {
  activeMembershipsNow,
  lateInvoicesNow,
  openOpportunitiesNow,
  quietMembersNow,
  recurringIncomeNow,
  seatsSoldNow,
} from "./now-figures"
import { periodTotals, thisPeriod } from "./overview"
import { ReceivedSection } from "./received-section"
import { CardSkeleton, FigureRow, NowCard, ReportCard, ReportCards } from "./report-card"
import { periodInWords, reportHref, yearBefore, type ReportPeriod } from "./report-period"
import { wholeMonths, type DateRange } from "./report-range"
import { reportToday } from "./report-today"
import { spaceRange, yesterdayOf } from "./space"

export function OverviewTab({ period }: Readonly<{ period: ReportPeriod }>) {
  return (
    <ReportCards>
      <Suspense fallback={<CardSkeleton wide />}><OverviewNow period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><ThisPeriod period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><ReceivedSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><MovementSection period={period} /></Suspense>
    </ReportCards>
  )
}

/** As of today: the period is only there to share the answers with the other cards, and for the links. */
async function OverviewNow({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range } = period
  const today = await reportToday()
  const thisMonth = wholeMonths(today, 1)
  const yesterday = yesterdayOf(today)
  const spaceDays = spaceRange(period, today) ?? { from: yesterday, to: yesterday }
  const [collection, income, movement, quiet, opportunities, space] = await Promise.all([
    collectionFigures(range.from, range.to),
    incomeFigures(range.from, range.to),
    movementFigures(thisMonth.from, thisMonth.to),
    quietMemberFigures(),
    opportunityStats(undefined, undefined, undefined, undefined, undefined),
    openSpaceFigures(spaceDays.from, spaceDays.to),
  ])

  return (
    <NowCard
      figures={[
        { ...lateInvoicesNow(collection), href: reportHref("money", period) },
        recurringIncomeNow(income),
        activeMembershipsNow(movement),
        { ...quietMembersNow(quiet), href: reportHref("people", period) },
        openOpportunitiesNow(opportunities && opportunityTotals(opportunities)),
        seatsSoldNow(space),
      ]}
    />
  )
}

async function ThisPeriod({ period }: Readonly<{ period: ReportPeriod }>) {
  const earlier = yearBefore(period)
  const [now, before] = await Promise.all([totalsOf(period.range), totalsOf(earlier.range)])

  return (
    <ReportCard title="This period" subtitle={`${periodInWords(period)}.`} wide>
      <FigureRow figures={thisPeriod(now, before, periodInWords(earlier), period)} />
    </ReportCard>
  )
}

async function totalsOf({ from, to }: DateRange) {
  const [received, runningCosts, income, movement, opportunities, dayPasses] = await Promise.all([
    receivedFigures(from, to),
    runningCostFigures(from, to),
    incomeFigures(from, to),
    movementFigures(from, to),
    opportunityFigures(from, to),
    dayPassFigures(from, to),
  ])
  return periodTotals({ received, runningCosts, income, movement, opportunities, dayPasses })
}
