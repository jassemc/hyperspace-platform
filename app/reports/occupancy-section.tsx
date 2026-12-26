import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatDayLabel } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getAnalyticsOccupancy } from "@/lib/service"
import type { OccupancyBucketDto } from "@/lib/service/HsService"
import { lastDays } from "./report-range"
import { SummaryTable } from "./summary-table"

const DAYS = 30

/** The API gives the rate as a fraction of capacity. */
const percent = (rate: number) => `${Math.round(rate * 100)}%`

export async function OccupancySection() {
  const { from, to } = lastDays(businessToday(await primaryTimeZone()), DAYS)
  // Documented as one bucket, but it answers with a series, oldest first.
  const buckets = await loadOrNull(
    "occupancy",
    getAnalyticsOccupancy({
      from: `${from}T00:00:00Z`,
      to: `${to}T23:59:59Z`,
      granularity: "day",
    }) as Promise<unknown> as Promise<OccupancyBucketDto[]>,
  )
  const peak = Math.max(0, ...(buckets ?? []).map((bucket) => bucket.occupancyRate))

  return (
    <SummaryTable
      title="People in the space"
      subtitle={`The last ${DAYS} days, latest first.${peak > 0 ? ` At the busiest, ${percent(peak)} of the hot desks.` : ""}`}
      emptyMessage={`No check-ins in the last ${DAYS} days.`}
      headers={["Day", "Most at once", "Hot desks", "Share", "Check-ins"]}
      rows={buckets?.toReversed().map((bucket) => [
        formatDayLabel(bucket.bucket, "UTC"),
        String(bucket.concurrent),
        String(bucket.capacity),
        bucket.capacity > 0 ? percent(bucket.occupancyRate) : "-",
        String(bucket.totalCheckins ?? 0),
      ])}
    />
  )
}
