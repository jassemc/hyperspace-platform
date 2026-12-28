"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { DataTable, type TableFilter } from "@/components/data-table"
import type {
  MembershipDto,
  MembershipPlanCountDto,
  MembershipStatsDto,
  MembershipStatus,
} from "@/lib/service/HsService"
import { membershipPath } from "./[id]/membership-route"
import { createColumns } from "./columns"
import { MembershipFormDialog } from "./membership-form-dialog"
import { MEMBERSHIP_STATUS_TABS } from "./membership-status"
import { membershipTotals } from "./totals"

interface MembershipTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: MembershipDto[] | null
  totalCount?: number
  stats?: MembershipStatsDto | null
  // The full, unfiltered-by-plan `byPlan` list, so the Plan select keeps
  // every option even once a plan is picked and `stats` narrows to it.
  planOptions?: MembershipPlanCountDto[] | null
  activeStatus?: MembershipStatus
  activePlanId?: string
  /** Member page: every row is theirs, so no Customer column and no Plan filter. */
  hideCustomer?: boolean
  showPlanFilter?: boolean
  /** Forwarded to the create dialog so the member select starts on them. */
  defaultMemberId?: string
}

export function MembershipTable({
  data,
  totalCount,
  stats,
  planOptions,
  activeStatus,
  activePlanId,
  hideCustomer = false,
  showPlanFilter = true,
  defaultMemberId,
}: Readonly<MembershipTableProps>) {
  const router = useRouter()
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

  const columns = createColumns({ onEdit: handleEdit, hideCustomer })

  const totals = membershipTotals(stats ?? null)

  const filters: TableFilter[] = [
    {
      key: "planId",
      label: "Plan",
      value: activePlanId,
      // No counts here: the API's are for every tab, not for the one shown.
      options: (planOptions ?? totals.plans).map(({ planId, name }) => ({ value: planId, label: name })),
    },
  ]

  return (
    <>
      {/* Remount on filter change so pagination is re-read from the URL. */}
      <DataTable
        key={`${activeStatus ?? "all"}-${activePlanId ?? "any"}`}
        columns={columns}
        data={data}
        totalCount={totalCount}
        filters={showPlanFilter ? filters : []}
        showStatusTabs={true}
        statusTabOptions={MEMBERSHIP_STATUS_TABS.map((tab) => ({
          ...tab,
          count: totals.countFor(tab.value),
        }))}
        statusAllCount={totals.total}
        serverSearch
        // On a member's page the list keeps its own search and its plain look.
        searchElsewhere={!hideCustomer}
        searchPlaceholder="Search memberships..."
        stacked={!hideCustomer}
        framed={!hideCustomer}
        onRowClick={hideCustomer ? undefined : ({ id }) => router.push(membershipPath(id))}
      />
      {isFormOpen && (
        <MembershipFormDialog
          key={editingMembership?.id || "create"}
          isOpen
          onClose={handleClose}
          editingMembership={editingMembership}
          defaultMemberId={defaultMemberId}
        />
      )}
    </>
  )
}
