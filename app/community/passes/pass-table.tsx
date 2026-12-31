"use client"

import { useRouter } from "next/navigation"
import type { DateRange } from "@/app/reports/report-range"
import { DataTable, type TableFilter } from "@/components/data-table"
import { rangeText } from "@/components/pickers/range-filter"
import type { MembershipDto, MembershipStatsDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { membershipPath } from "../memberships/[id]/membership-route"
import { membershipTotals } from "../memberships/totals"
import { columns, personColumns } from "./columns"
import { PASS_STATUS_TABS } from "./pass-words"

/** `data` is null when it could not be loaded, which must not read as none. */
export function PassTable({
  data,
  totalCount,
  stats,
  days = null,
  onePerson = false,
}: Readonly<{
  data: MembershipDto[] | null
  totalCount: number
  stats: MembershipStatsDto | null
  /** Only the passes for these days; null for all of them. */
  days?: DateRange | null
  /** On a person's page every pass is theirs. */
  onePerson?: boolean
}>) {
  const router = useRouter()
  const totals = membershipTotals(stats)
  const filters: TableFilter[] = [
    {
      kind: "dateRange",
      label: "Dates",
      fromKey: "from",
      toKey: "to",
      fromValue: days?.from,
      toValue: days?.to,
      wholeDays: true,
      presets: [
        { label: "Today", days: 0 },
        { label: "Last 7 days", days: 7 },
        { label: "Last 30 days", days: 30 },
      ],
    },
  ]
  return (
    <DataTable
      columns={onePerson ? personColumns : columns}
      data={data}
      totalCount={totalCount}
      showStatusTabs
      statusTabOptions={PASS_STATUS_TABS.map((tab) => ({ ...tab, count: totals.countFor(tab.value) }))}
      statusAllCount={totals.total}
      // A person's page has a few passes at most.
      filters={onePerson ? [] : filters}
      // The API counts days in Tunis, wherever the reader is.
      timeZone={DEFAULT_TIMEZONE}
      pinned={days && <p>Passes for {rangeText(days)}.</p>}
      serverSearch
      searchElsewhere
      stacked
      framed
      onRowClick={({ id }) => router.push(membershipPath(id))}
    />
  )
}
