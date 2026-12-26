"use client"

import { LOAD_FAILED } from "@/app/today/section"
import { DataTable } from "@/components/data-table"
import type { ChargeDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"

interface ChargeTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: ChargeDto[] | null
  totalCount?: number
  /** Member page: every row is theirs. */
  hideCustomer?: boolean
}

export function ChargeTable({
  data,
  totalCount,
  hideCustomer = false,
}: Readonly<ChargeTableProps>) {
  const columns = createColumns({ hideCustomer })

  if (!data) return <p className="px-4 text-destructive">{LOAD_FAILED}</p>

  return (
    <DataTable
      columns={columns}
      data={data}
      serverSearch
      searchPlaceholder={hideCustomer ? "Find a charge" : "Find a charge or customer"}
      totalCount={typeof totalCount === "number" ? totalCount : undefined}
    />
  )
}
