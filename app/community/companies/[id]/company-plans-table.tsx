"use client"

import { useState } from "react"
import { DataTable } from "@/components/data-table"
import { MembershipFormDialog } from "@/app/community/memberships/membership-form-dialog"
import type { MembershipActions } from "@/app/community/memberships/use-membership-mutations"
import { MEMBERSHIP_STATUS_TABS } from "@/app/community/memberships/membership-status"
import { membershipTotals } from "@/app/community/memberships/totals"
import type { MembershipDto, MembershipStatsDto, MembershipStatus } from "@/lib/service/HsService"
import { createPlanColumns } from "./plans-columns"
import {
  cancelCompanyMembershipAction,
  renewCompanyMembershipAction,
  pauseCompanyMembershipAction,
  resumeCompanyMembershipAction,
} from "./actions"

// The memberships module owns the lifecycle actions; these wrappers just
// also revalidate the company page, since that's what the user is looking at.
const COMPANY_ACTIONS: MembershipActions = {
  cancel: cancelCompanyMembershipAction, renew: renewCompanyMembershipAction,
  pause: pauseCompanyMembershipAction, resume: resumeCompanyMembershipAction,
}

interface CompanyPlansTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: MembershipDto[] | null
  totalCount?: number
  companyId: string
  activeStatus?: MembershipStatus
  stats?: MembershipStatsDto | null
}

export function CompanyPlansTable({
  data,
  totalCount,
  companyId,
  activeStatus,
  stats,
}: Readonly<CompanyPlansTableProps>) {
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingMembership, setEditingMembership] = useState<MembershipDto | null>(null)

  const handleEdit = (membership: MembershipDto) => {
    setEditingMembership(membership)
    setIsFormOpen(true)
  }

  const handleClose = () => {
    setIsFormOpen(false)
    setEditingMembership(null)
  }

  const columns = createPlanColumns({
    companyId,
    onEdit: handleEdit,
    actions: COMPANY_ACTIONS,
  })

  const totals = membershipTotals(stats ?? null)

  return (
    <>
      {/* Remount on status change so pagination is re-read from the URL. */}
      <DataTable
        key={activeStatus ?? "all"}
        columns={columns}
        data={data}
        totalCount={totalCount}
        showStatusTabs
        statusTabOptions={MEMBERSHIP_STATUS_TABS.map((tab) => ({
          ...tab,
          count: totals.countFor(tab.value),
        }))}
        statusAllCount={totals.total}
        serverSearch
        searchPlaceholder="Search memberships..."
      />
      {isFormOpen && (
        <MembershipFormDialog
          key={editingMembership?.id || "create"}
          isOpen
          onClose={handleClose}
          editingMembership={editingMembership}
        />
      )}
    </>
  )
}
