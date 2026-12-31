import { SplitList } from "./bars"
import { incomeByPlanFigures } from "./figures"
import { counted } from "./figures-text"
import { sourceName } from "./money"
import { ReportCard } from "./report-card"
import type { ReportPeriod } from "./report-period"

export async function IncomeSourcesSection({
  period: { range },
  wide = false,
}: Readonly<{ period: ReportPeriod; wide?: boolean }>) {
  const buckets = await incomeByPlanFigures(range.from, range.to)
  const sources = buckets?.toSorted((a, b) => b.totalHt - a.totalHt)

  return (
    <ReportCard
      title="Where the income comes from"
      wide={wide}
      chart={
        sources && (
          <SplitList
            rows={sources.map(({ bucket, totalHt, chargeCount }) => ({
              id: bucket,
              label: sourceName(bucket),
              value: totalHt,
              note: counted(chargeCount, "charge"),
            }))}
          />
        )
      }
      table={{
        headers: [],
        rows: sources?.map(({ bucket }) => [bucket]),
        emptyMessage: "No income in this period.",
      }}
    />
  )
}
