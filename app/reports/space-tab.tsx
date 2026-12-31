import { Suspense } from "react"
import { bookingStats, bookingTotals } from "@/app/booking/bookings/stats"
import { openSpaceFigures } from "./figures"
import { bookingsNow, seatsSoldNow } from "./now-figures"
import { OccupancySection } from "./occupancy-section"
import { OpenSpaceSection } from "./open-space-section"
import { CardSkeleton, NowCard, ReportCards } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { reportToday } from "./report-today"
import { RoomTypesSection } from "./room-types-section"
import { spaceRange, yesterdayOf } from "./space"

export function SpaceTab({ period }: Readonly<{ period: ReportPeriod }>) {
  return (
    <ReportCards>
      <Suspense fallback={<CardSkeleton wide />}><SpaceNow period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><OpenSpaceSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><RoomTypesSection period={period} /></Suspense>
      <Suspense fallback={<CardSkeleton wide />}><OccupancySection period={period} /></Suspense>
    </ReportCards>
  )
}

/** As of today: the period is only there to share the answer with the card under it. */
async function SpaceNow({ period }: Readonly<{ period: ReportPeriod }>) {
  const today = await reportToday()
  const yesterday = yesterdayOf(today)
  const { from, to } = spaceRange(period, today) ?? { from: yesterday, to: yesterday }
  const [space, stats] = await Promise.all([openSpaceFigures(from, to), bookingStats()])
  return <NowCard figures={[seatsSoldNow(space), ...bookingsNow(stats && bookingTotals(stats))]} />
}
