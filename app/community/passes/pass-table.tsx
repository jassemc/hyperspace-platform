"use client"

import { useRouter } from "next/navigation"
import { DataTable } from "@/components/data-table"
import type { MembershipDto, MembershipStatsDto } from "@/lib/service/HsService"
import { membershipPath } from "../memberships/[id]/membership-route"
import { membershipTotals } from "../memberships/totals"
import { columns, personColumns } from "./columns"
import { PASS_STATUS_TABS } from "./pass-words"

/** `data` is null when it could not be loaded, which must not read as none. */
export function PassTable({
  data,
  totalCount,
  stats,
  onePerson = false,
}: Readonly<{
  data: MembershipDto[] | null
  totalCount: number
  stats: MembershipStatsDto | null
  /** On a person's page every pass is theirs. */
  onePerson?: boolean
}>) {
  const router = useRouter()
  const totals = membershipTotals(stats)
  return (
    <DataTable
      columns={onePerson ? personColumns : columns}
      data={data}
      totalCount={totalCount}
      showStatusTabs
      statusTabOptions={PASS_STATUS_TABS.map((tab) => ({ ...tab, count: totals.countFor(tab.value) }))}
      statusAllCount={totals.total}
      serverSearch
      searchElsewhere
      stacked
      framed
      onRowClick={({ id }) => router.push(membershipPath(id))}
    />
  )
}
