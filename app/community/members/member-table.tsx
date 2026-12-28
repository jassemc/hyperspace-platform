"use client"

import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { DataTable, type TableFilter } from "@/components/data-table"
import { MemberFormDialog } from "./member-form-dialog"
import type { MemberDto, MemberStatsDto, MemberStatus } from "@/lib/service/HsService"
import { memberPath } from "./[id]/member-route"
import { createColumns } from "./columns"
import { MEMBER_STATUS_TABS } from "./member-status"
import { memberTotals } from "./totals"

interface MemberTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: MemberDto[] | null
  totalCount?: number
  stats?: MemberStatsDto | null
  activeStatus?: MemberStatus
  /** ISO instants owned by the Created range filter. */
  activeCreatedFrom?: string
  activeCreatedTo?: string
  /** On a company's page. */
  hideCompany?: boolean
  actions?: (member: MemberDto, onEdit: () => void) => ReactNode
}

export function MemberTable({
  data,
  totalCount,
  stats,
  activeStatus,
  activeCreatedFrom,
  activeCreatedTo,
  hideCompany,
  actions,
}: Readonly<MemberTableProps>) {
  const router = useRouter()
  const [editingMember, setEditingMember] = useState<MemberDto | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)

  const handleEdit = (member: MemberDto) => {
    setEditingMember(member)
    setIsFormOpen(true)
  }

  const handleClose = () => {
    setIsFormOpen(false)
    setEditingMember(null)
  }

  const columns = createColumns({
    onEdit: handleEdit,
    hideCompany,
    actions: actions && ((member) => actions(member, () => handleEdit(member))),
  })

  const totals = memberTotals(stats ?? null)

  const filters: TableFilter[] = [
    {
      kind: "dateRange",
      label: "Created",
      fromKey: "createdFrom",
      toKey: "createdTo",
      fromValue: activeCreatedFrom,
      toValue: activeCreatedTo,
      presets: [
        { label: "Today", days: 0 },
        { label: "Last 7 days", days: 7 },
        { label: "Last 30 days", days: 30 },
      ],
    },
  ]

  return (
    <>
      {/* Remount on filter change so pagination is re-read from the URL. */}
      <DataTable
        key={`${activeStatus ?? "all"}-${activeCreatedFrom ?? ""}-${activeCreatedTo ?? ""}`}
        columns={columns}
        data={data}
        totalCount={totalCount}
        filters={filters}
        showStatusTabs={true}
        statusTabOptions={MEMBER_STATUS_TABS.map((tab) => ({
          ...tab,
          count: totals.countFor(tab.value),
        }))}
        statusAllCount={totals.total}
        serverSearch
        searchElsewhere
        stacked
        framed
        onRowClick={({ id }) => router.push(memberPath(id))}
      />
      {isFormOpen && (
        <MemberFormDialog
          key={editingMember?.id || "create"}
          isOpen
          onClose={handleClose}
          editingMember={editingMember}
        />
      )}
    </>
  )
}
