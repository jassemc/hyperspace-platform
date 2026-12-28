"use client"

import { DataTable } from "@/components/data-table"
import type { ChargeDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"

interface ChargeTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: ChargeDto[] | null
  totalCount?: number
  /** Member page: every row is theirs. */
  hideCustomer?: boolean
  /** The look of the lists under Operations: status buttons, a frame, blocks on a phone. */
  framed?: boolean
  /** For the status buttons, when known. */
  counts?: { total: number; uninvoiced: number }
}

export function ChargeTable({
  data,
  totalCount,
  hideCustomer = false,
  framed = false,
  counts,
}: Readonly<ChargeTableProps>) {
  const columns = createColumns({ hideCustomer, framed })

  return (
    <DataTable
      columns={columns}
      data={data}
      serverSearch
      searchPlaceholder={hideCustomer ? "Find a charge" : "Find a charge or customer"}
      totalCount={totalCount}
      showStatusTabs={framed}
      statusTabOptions={[{ value: "uninvoiced", label: "To invoice", count: counts?.uninvoiced }]}
      statusAllCount={counts?.total}
      searchElsewhere={framed}
      stacked={framed}
      framed={framed}
    />
  )
}
