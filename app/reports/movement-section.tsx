import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { getAnalyticsMembershipMovement } from "@/lib/service"
import type { MembershipMovementDto } from "@/lib/service/HsService"
import { PairedBars } from "./bars"
import { net } from "./people"
import { monthYear, wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

export async function MovementSection() {
  const range = wholeMonths(businessToday(), MONTHS)
  const current = range.to.slice(0, 7)
  // Documented as one row, but it answers with every month of the range.
  const months = await loadOrNull(
    "memberships started and ended",
    getAnalyticsMembershipMovement(range) as Promise<unknown> as Promise<MembershipMovementDto[]>,
  )
  const moved =
    months && (months.some(({ started, ended, activeAtEnd }) => started || ended || activeAtEnd) ? months : [])

  return (
    <SummaryTable
      title="Memberships started and ended"
      subtitle="Every membership, as the Memberships page lists them. Day passes are not counted."
      emptyMessage="No memberships in the last six months."
      headers={["Month", "Started", "Ended", "Net", "Active at the end"]}
      chart={
        moved && (
          <PairedBars
            unit="count"
            legend={["Started", "Ended"]}
            rows={moved.map(({ month, started, ended }) => ({
              label: monthYear(month),
              first: started,
              second: ended,
              unfinished: month === current,
            }))}
          />
        )
      }
      rows={moved?.map(({ month, started, ended, activeAtEnd }) => [
        month === current ? `${monthYear(month)}, so far` : monthYear(month),
        String(started),
        String(ended),
        net(started, ended),
        String(activeAtEnd),
      ])}
    />
  )
}
