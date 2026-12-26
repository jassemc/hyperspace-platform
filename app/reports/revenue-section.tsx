import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatPriceHt } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getAnalyticsRevenue } from "@/lib/service"
import type { RevenueBucketDto } from "@/lib/service/HsService"
import { monthYear, wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

export async function RevenueSection() {
  const range = wholeMonths(businessToday(await primaryTimeZone()), MONTHS)
  // Documented as one bucket, but it answers with a series.
  const buckets = await loadOrNull(
    "billed amounts",
    getAnalyticsRevenue({ ...range, groupBy: "month" }) as Promise<unknown> as Promise<RevenueBucketDto[]>,
  )

  return (
    <SummaryTable
      title="Billed by month"
      subtitle="Charges by the month they were made, paid or not. The last six months."
      emptyMessage="Nothing was billed in the last six months."
      headers={["Month", "Before tax", "VAT", "With tax", "Charges"]}
      rows={buckets?.map((bucket) => [
        monthYear(bucket.bucket),
        formatPriceHt(bucket.totalHt),
        formatPriceHt(bucket.totalVat),
        formatPriceHt(bucket.totalTtc),
        String(bucket.chargeCount),
      ])}
    />
  )
}
