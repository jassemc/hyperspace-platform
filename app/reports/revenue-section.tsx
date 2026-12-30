import { formatPriceHt } from "@/lib/format"
import { chargesByMonthFigures } from "./figures"
import { ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"

export async function RevenueSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, months } = period
  const buckets = await chargesByMonthFigures(range.from, range.to)
  const charged = buckets?.some(({ chargeCount }) => chargeCount > 0)
  const label = monthLabel(period)

  return (
    <ReportCard
      title="Charges by month"
      subtitle="By the month they were made, whether or not they are invoiced or paid. Deposits are left out."
      wide
      link={{ href: "/billing/charges", label: "Charges" }}
      table={{
        headers: ["Month", "Total HT", "VAT", "Total TTC", "Charges"],
        rows:
          buckets &&
          (charged ? months : []).map((month) => {
            const bucket = buckets.find((row) => row.bucket === month)
            return [
              label(month),
              formatPriceHt(bucket?.totalHt ?? 0),
              formatPriceHt(bucket?.totalVat ?? 0),
              formatPriceHt(bucket?.totalTtc ?? 0),
              String(bucket?.chargeCount ?? 0),
            ]
          }),
        emptyMessage: "No charges in this period.",
      }}
    />
  )
}
