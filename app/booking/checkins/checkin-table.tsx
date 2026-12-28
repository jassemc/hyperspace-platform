"use client"

import { useRouter } from "next/navigation"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { DataTable, type TableFilter } from "@/components/data-table"
import type { CheckinDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"

interface CheckinTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: CheckinDto[] | null
  totalCount?: number
  locationNames?: Record<string, string>
  timeZone: string
  /** ISO instants of the Dates filter. */
  activeFrom?: string
  activeTo?: string
  /** Member page: every row is theirs, and the list has no tabs and filters. */
  hideMember?: boolean
}

export function CheckinTable({
  data,
  totalCount,
  locationNames = {},
  timeZone,
  activeFrom,
  activeTo,
  hideMember = false,
}: Readonly<CheckinTableProps>) {
  const router = useRouter()
  const filters: TableFilter[] = [
    {
      kind: "dateRange",
      label: "Dates",
      fromKey: "from",
      toKey: "to",
      fromValue: activeFrom,
      toValue: activeTo,
      presets: [
        { label: "Today", days: 0 },
        { label: "Last 7 days", days: 7 },
        { label: "Last 30 days", days: 30 },
      ],
    },
  ]

  return (
    <DataTable
      columns={createColumns({ locationNames, hideMember, timeZone })}
      data={data}
      totalCount={totalCount}
      filters={hideMember ? [] : filters}
      timeZone={timeZone}
      showStatusTabs={!hideMember}
      statusTabOptions={[{ value: "open", label: "Here now" }]}
      serverSearch
      searchElsewhere={!hideMember}
      searchPlaceholder="Find a check-in"
      stacked
      framed={!hideMember}
      onRowClick={hideMember ? undefined : ({ memberId }) => router.push(memberPath(memberId))}
    />
  )
}
