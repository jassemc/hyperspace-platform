import { Suspense } from "react"
import { noLocationYet } from "@/lib/locations"
import { memberStats, memberTotals } from "@/app/community/members/stats"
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
} from "./figures"
import { IncomeSourcesSection } from "./income-sources-section"
import {
  activeMembershipsNow,
  lateInvoicesNow,
  openOpportunitiesNow,
  quietMembersNow,
  recurringIncomeNow,
  seatsSoldNow,
} from "./now-figures"
import { periodTotals, periodTrends, thisPeriod } from "./overview"
import { CardSkeleton, NowCard, ReportCards, StatCards, StatSection } from "./report-card"
import { comparedWith, periodBefore, tabLink, type ReportPeriod } from "./report-period"
import { wholeMonths, type DateRange } from "./report-range"
import { reportToday } from "./report-today"
import { CostsByCategorySection, IncomeAndCostsSection } from "./running-costs-section"
import { yesterdayAlone } from "./space"

export function OverviewTab({ period }: Readonly<{ period: ReportPeriod }>) {
  return (
    <ReportCards>
      <Suspense fallback={<CardSkeleton wide />}><IncomeAndCostsSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><ThisPeriod period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><OverviewNow period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><IncomeSourcesSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><CostsByCategorySection period={period} /></Suspense>
    </ReportCards>
  )
}

/** As of today: the period is only there to share an answer with the other cards, and for the links. */
async function OverviewNow({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range } = period
  const today = await reportToday()
  const lastYear = wholeMonths(today, 12)
  const yesterday = yesterdayAlone(today)
  const [collection, income, movement, quiet, members, opportunities, space] = await Promise.all([
    collectionFigures(range.from, range.to),
    incomeFigures(lastYear.from, lastYear.to),
    movementFigures(lastYear.from, lastYear.to),
    quietMemberFigures(),
    memberStats(undefined, undefined, undefined, undefined),
    opportunityStats(undefined, undefined, undefined, undefined, undefined),
    openSpaceFigures(yesterday.from, yesterday.to),
  ])

  return (
    <NowCard
      figures={[
        { ...lateInvoicesNow(collection), ...tabLink("money", period) },
        recurringIncomeNow(income),
        activeMembershipsNow(movement),
        { ...quietMembersNow(quiet, members ? memberTotals(members).countFor("active") : undefined), ...tabLink("people", period) },
        openOpportunitiesNow(opportunities && opportunityTotals(opportunities)),
        seatsSoldNow(space, !space && (await noLocationYet())),
      ]}
    />
  )
}

async function ThisPeriod({ period }: Readonly<{ period: ReportPeriod }>) {
  const earlier = periodBefore(period)
  const [now, before] = await Promise.all([figuresOf(period.range), figuresOf(earlier.range)])
  const nothingBefore = Object.values(before).every((figure) => figure === null)

  return (
    <StatSection
      title="In figures"
      subtitle={nothingBefore ? "The period before could not be loaded." : `Compared with ${comparedWith(earlier)}.`}
    >
      <StatCards figures={thisPeriod(periodTotals(now), periodTotals(before), periodTrends(now), period)} />
    </StatSection>
  )
}

async function figuresOf({ from, to }: DateRange) {
  const [income, movement, opportunities, dayPasses] = await Promise.all([
    incomeFigures(from, to),
    movementFigures(from, to),
    opportunityFigures(from, to),
    dayPassFigures(from, to),
  ])
  return { income, movement, opportunities, dayPasses }
}
