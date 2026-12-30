import { formatSum } from "@/lib/format"
import { hasBars } from "./bar-math"
import { RowBars } from "./bars"
import { incomeByPlanFigures } from "./figures"
import { shareText } from "./figures-text"
import { sourceName } from "./money"
import { ReportCard } from "./report-card"
import type { ReportPeriod } from "./report-period"

export async function IncomeSourcesSection({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const buckets = await incomeByPlanFigures(range.from, range.to)
  const sources = buckets?.toSorted((a, b) => b.totalHt - a.totalHt)
  // A source with more given back than charged has no share, and the others still add up to 100%.
  const total = sources?.reduce((sum, { totalHt }) => sum + Math.max(totalHt, 0), 0) ?? 0

  return (
    <ReportCard
      title="Where the income comes from"
      subtitle="The whole period together, HT."
      wide={(sources?.length ?? 0) > 6}
      chart={
        sources &&
        hasBars([{ parts: sources.map(({ totalHt }) => totalHt) }]) && (
          <RowBars rows={sources.map(({ bucket, totalHt }) => ({ id: bucket, label: sourceName(bucket), value: totalHt }))} />
        )
      }
      table={{
        headers: ["Source", "Income HT", "Share", "Charges"],
        rows: sources?.map(({ bucket, totalHt, chargeCount }) => [
          sourceName(bucket),
          formatSum(totalHt),
          shareText(totalHt, total),
          String(chargeCount),
        ]),
        emptyMessage: "No income in this period.",
      }}
    />
  )
}
