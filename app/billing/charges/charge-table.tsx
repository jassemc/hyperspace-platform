"use client"

import { DataTable, type TableFilter } from "@/components/data-table"
import type { ChargeDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"

interface ChargeTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: ChargeDto[] | null
  totalCount?: number
  /** Member page: every row is theirs. */
  hideCustomer?: boolean
  filters?: TableFilter[]
  /** For the status buttons, when known. */
  counts?: { total?: number; uninvoiced?: number }
}

export function ChargeTable({
  data,
  totalCount,
  hideCustomer = false,
  filters,
  counts,
}: Readonly<ChargeTableProps>) {
  const columns = createColumns({ hideCustomer })

  return (
    <DataTable
      columns={columns}
      data={data}
      serverSearch
      totalCount={totalCount}
      showStatusTabs
      statusTabOptions={[{ value: "uninvoiced", label: "To invoice", count: counts?.uninvoiced }]}
      statusAllCount={counts?.total}
      filters={filters}
      searchElsewhere
      stacked
      framed
    />
  )
}
