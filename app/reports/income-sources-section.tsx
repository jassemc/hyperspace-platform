import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatSum } from "@/lib/format"
import { getAnalyticsRevenue } from "@/lib/service"
import { RowBars } from "./bars"
import { shareText } from "./figures-text"
import { sourceName } from "./money"
import { lastSixMonths } from "./report-range"
import { reportToday } from "./report-today"
import { SummaryTable } from "./summary-table"

export async function IncomeSourcesSection() {
  const { range } = lastSixMonths(await reportToday())
  const buckets = await loadOrNull("income by source", getAnalyticsRevenue({ ...range, groupBy: "plan" }))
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
