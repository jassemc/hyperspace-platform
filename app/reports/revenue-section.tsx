import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatPriceHt } from "@/lib/format"
import { getAnalyticsRevenue } from "@/lib/service"
import { lastSixMonths, monthsIn } from "./report-range"
import { reportToday } from "./report-today"
import { SummaryTable } from "./summary-table"

export async function RevenueSection() {
  const { range, label } = lastSixMonths(await reportToday())
  const buckets = await loadOrNull("charges by month", getAnalyticsRevenue({ ...range, groupBy: "month" }))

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
            label(month),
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
