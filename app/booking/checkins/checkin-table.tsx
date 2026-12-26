"use client"

import { DataTable } from "@/components/data-table"
import type { CheckinDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"

interface CheckinTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: CheckinDto[] | null
  totalCount?: number
  locationNames?: Record<string, string>
  timeZone: string
  /** Member page: every row is theirs. */
  hideMember?: boolean
  showTabs?: boolean
}

export function CheckinTable({
  data,
  totalCount,
  locationNames = {},
  timeZone,
  hideMember = false,
  showTabs = false,
}: Readonly<CheckinTableProps>) {
  return (
    <DataTable
      columns={createColumns({ locationNames, hideMember, timeZone })}
      data={data}
      totalCount={totalCount}
      showStatusTabs={showTabs}
      statusTabOptions={[{ value: "open", label: "Here now" }]}
      serverSearch
      searchPlaceholder={hideMember ? "Find a check-in" : "Find a member"}
      stacked
    />
  )
}
