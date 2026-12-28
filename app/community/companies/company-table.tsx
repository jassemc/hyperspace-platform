"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { DataTable, type TableFilter } from "@/components/data-table"
import { CompanyFormDialog } from "./company-form-dialog"
import type { CompanyDto, CompanyStatsDto } from "@/lib/service/HsService"
import { companyPath } from "./[id]/company-route"
import { COMPANY_STATUS_TABS } from "./company-status"
import { createColumns } from "./columns"

interface CompanyTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: CompanyDto[] | null
  totalCount?: number
  /** Null when they could not be loaded: the tabs then show no counts. */
  stats: CompanyStatsDto | null
  /** ISO instants owned by the Created range filter. */
  activeCreatedFrom?: string
  activeCreatedTo?: string
}

export function CompanyTable({
  data,
  totalCount,
  stats,
  activeCreatedFrom,
  activeCreatedTo,
}: Readonly<CompanyTableProps>) {
  const router = useRouter()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingCompany, setEditingCompany] = useState<CompanyDto | null>(null)

  const handleEdit = (company: CompanyDto) => {
    setEditingCompany(company)
    setIsFormOpen(true)
  }

  const handleClose = () => {
    setIsFormOpen(false)
    setEditingCompany(null)
  }

  const columns = createColumns({
    onEdit: handleEdit,
  })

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
      <DataTable
        columns={columns}
        data={data}
        totalCount={totalCount}
        filters={filters}
        showStatusTabs
        statusTabOptions={COMPANY_STATUS_TABS.map((tab) => ({
          ...tab,
          count: stats?.byStatus.find((row) => row.status === tab.value)?.count,
        }))}
        statusAllCount={stats?.total}
        serverSearch
        searchElsewhere
        stacked
        framed
        onRowClick={({ id }) => router.push(companyPath(id))}
      />
      {isFormOpen && (
        <CompanyFormDialog
          key={editingCompany?.id || "create"}
          isOpen
          onClose={handleClose}
          editingCompany={editingCompany}
        />
      )}
    </>
  )
}
