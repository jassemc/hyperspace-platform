import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatDayLabel } from "@/lib/format"
import { getAnalyticsMemberships } from "@/lib/service"
import type { MembershipAnalyticsDto } from "@/lib/service/HsService"
import { monthYear } from "./report-range"
import { SummaryTable } from "./summary-table"

export async function MembershipSection() {
  const figures = await loadOrNull(
    "membership figures",
    getAnalyticsMemberships({ expiringWithinDays: 30 }) as Promise<MembershipAnalyticsDto>,
  )

  return (
    <div className="space-y-10">
      <SummaryTable
        title="Active memberships by plan"
        emptyMessage="No active memberships."
        headers={["Plan", "Active"]}
        rows={figures?.activeByPlan.map((row) => [row.planName, String(row.activeCount)])}
      />
      <SummaryTable
        title="Memberships ending in 30 days"
        emptyMessage="None end in the next 30 days."
        headers={["Customer", "Plan", "Ends"]}
        rows={figures?.expiring.map((row) => [
          row.companyName ?? row.memberName ?? "-",
          row.planName,
          formatDayLabel(row.endsAt, "UTC"),
        ])}
      />
      <SummaryTable
        title="How many memberships end"
        subtitle="Grouped by the month they started."
        emptyMessage="No memberships yet."
        headers={["Started in", "Started", "Ended since", "Share"]}
        rows={figures?.churnByCohort.map((row) => [
          monthYear(row.cohort),
          String(row.started),
          String(row.ended),
          `${Math.round(row.churnRate * 100)}%`,
        ])}
      />
    </div>
  )
}
