import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatPriceHt } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getAnalyticsRevenue } from "@/lib/service"
import type { RevenueBucketDto } from "@/lib/service/HsService"
import { monthsIn, monthYear, wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

export async function RevenueSection() {
  const range = wholeMonths(businessToday(await primaryTimeZone()), MONTHS)
  // Documented as one bucket, but it answers with a series.
  const buckets = await loadOrNull(
    "charges by month",
    getAnalyticsRevenue({ ...range, groupBy: "month" }) as Promise<unknown> as Promise<RevenueBucketDto[]>,
  )

  return (
    <SummaryTable
      title="Charges by month"
      subtitle="By the month they were made, whether or not they are invoiced or paid. Deposits are left out. The last six months."
      emptyMessage="No charges in the last six months."
      headers={["Month", "Total HT", "VAT", "Total TTC", "Charges"]}
      rows={
        buckets &&
        monthsIn(range).map((month) => {
          const bucket = buckets.find((row) => row.bucket === month)
          return [
            monthYear(month),
            formatPriceHt(bucket?.totalHt ?? 0),
            formatPriceHt(bucket?.totalVat ?? 0),
            formatPriceHt(bucket?.totalTtc ?? 0),
            String(bucket?.chargeCount ?? 0),
          ]
        })
      }
    />
  )
}
