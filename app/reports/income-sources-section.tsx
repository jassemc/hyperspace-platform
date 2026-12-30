import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatSum } from "@/lib/format"
import { getAnalyticsRevenue } from "@/lib/service"
import type { RevenueBucketDto } from "@/lib/service/HsService"
import { RowBars } from "./bars"
import { shareText, sourceName } from "./money"
import { wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

export async function IncomeSourcesSection() {
  // Documented as one bucket, but it answers with one for each source.
  const buckets = await loadOrNull(
    "income by source",
    getAnalyticsRevenue({ ...wholeMonths(businessToday(), MONTHS), groupBy: "plan" }) as Promise<unknown> as Promise<
      RevenueBucketDto[]
    >,
  )
  const sources = buckets?.toSorted((a, b) => b.totalHt - a.totalHt)
  // A source with more given back than charged has no share, and the others still add up to 100%.
  const total = sources?.reduce((sum, { totalHt }) => sum + Math.max(totalHt, 0), 0) ?? 0

  return (
    <SummaryTable
      title="Where income comes from"
      subtitle="The last six months together, HT."
      emptyMessage="No income in the last six months."
      headers={["Source", "Income HT", "Share", "Charges"]}
      chart={
        sources && (
          <RowBars rows={sources.map(({ bucket, totalHt }) => ({ id: bucket, label: sourceName(bucket), value: totalHt }))} />
        )
      }
      rows={sources?.map(({ bucket, totalHt, chargeCount }) => [
        sourceName(bucket),
        formatSum(totalHt),
        shareText(totalHt, total),
        String(chargeCount),
      ])}
    />
  )
}
