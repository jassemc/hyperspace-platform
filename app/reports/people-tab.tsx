import { Suspense } from "react"
import { memberStats, memberTotals } from "@/app/community/members/stats"
import { membershipStats, membershipTotals } from "@/app/community/memberships/stats"
import { DayPassesSection, RegularBuyersSection } from "./day-passes-section"
import { membershipFigures, movementFigures } from "./figures"
import { ActiveByPlanSection, EndedByStartSection, EndingSoonSection } from "./membership-section"
import { MovementSection } from "./movement-section"
import { peopleNow } from "./now-figures"
import { QuietMembersSection } from "./quiet-members-section"
import { CardSkeleton, NowCard, ReportCards } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { wholeMonths } from "./report-range"
import { reportToday } from "./report-today"
import { TrialDaysSection } from "./trial-days-section"

/** Half cards come in pairs, so that none is left alone. */
export function PeopleTab({ period }: Readonly<{ period: ReportPeriod }>) {
  return (
    <ReportCards>
      <Suspense fallback={<CardSkeleton wide />}><PeopleNow /></Suspense>
      <Suspense fallback={<CardSkeleton />}><ActiveByPlanSection /></Suspense>
      <Suspense fallback={<CardSkeleton />}><EndingSoonSection /></Suspense>
      <Suspense fallback={<CardSkeleton />}><EndedByStartSection /></Suspense>
      <Suspense fallback={<CardSkeleton />}><QuietMembersSection /></Suspense>
      <Suspense fallback={<CardSkeleton />}><MovementSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><TrialDaysSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><DayPassesSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton />}><RegularBuyersSection period={period} /></Suspense>
    </ReportCards>
  )
}

async function PeopleNow() {
  const thisMonth = wholeMonths(await reportToday(), 1)
  const [members, memberships, movement, figures] = await Promise.all([
    memberStats(undefined, undefined, undefined, undefined),
    membershipStats(undefined, undefined, undefined, undefined, undefined, "false"),
    movementFigures(thisMonth.from, thisMonth.to),
    membershipFigures(),
  ])
  return (
    <NowCard
      groups={peopleNow(
        members && memberTotals(members),
        memberships && membershipTotals(memberships),
        movement,
        figures && figures.expiring,
      )}
    />
  )
}
