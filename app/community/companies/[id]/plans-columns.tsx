"use client"

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import type { MembershipDto, MembershipStatus } from "@/lib/service/HsService"
import type { ColumnDef } from "@tanstack/react-table"
import { formatDate } from "@/lib/format"
import { MEMBERSHIP_STATUS_CLASSES, MEMBERSHIP_STATUS_LABELS } from "@/app/community/memberships/membership-status"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { MembershipRowActions } from "@/app/community/memberships/membership-row-actions"
import type { MembershipActions } from "@/app/community/memberships/use-membership-mutations"

interface ColumnsProps {
  companyId: string
  onEdit: (membership: MembershipDto) => void
  actions?: MembershipActions
}

export const createPlanColumns = ({
  companyId,
  onEdit,
  actions,
}: ColumnsProps): ColumnDef<MembershipDto>[] => [
  {
    id: "name",
    header: "Plan",
    cell: ({ row }) => (
      <Link href={membershipPath(row.original.id)} prefetch={false} className="font-medium hover:underline">
        {row.original.plan.name || "Unknown plan"}
      </Link>
    ),
  },
  {
    id: "subscriber",
    header: "Subscriber",
    cell: ({ row }) => {
      const membership = row.original
      const subscriber = membership.member?.fullName ?? membership.company?.name
      if (!subscriber) return <span>-</span>

      return (
        <div className="flex items-center gap-2">
          <span>{subscriber}</span>
          {!membership.memberId && (
            <Badge variant="outline" className="text-xs">
              Company
            </Badge>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const value = row.getValue<MembershipStatus>("status")
      if (!value) return <span>-</span>

      return (
        <Badge variant="secondary" className={`${MEMBERSHIP_STATUS_CLASSES[value] ?? ""} border-0`}>
          {MEMBERSHIP_STATUS_LABELS[value] ?? value}
        </Badge>
      )
    },
  },
  {
    accessorKey: "startsAt",
    header: "Starts",
    cell: ({ row }) => <span>{formatDate(row.getValue<string>("startsAt"))}</span>,
  },
  {
    accessorKey: "endsAt",
    header: "Ends",
    cell: ({ row }) => <span>{formatDate(row.getValue<string | null>("endsAt"))}</span>,
  },
  {
    accessorKey: "cancelledAt",
    header: "Cancelled",
    cell: ({ row }) => <span>{formatDate(row.getValue<string | null>("cancelledAt"))}</span>,
  },
  {
    accessorKey: "notes",
    header: "Notes",
    cell: ({ row }) => <span>{row.getValue<string | null>("notes") || "-"}</span>,
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <MembershipRowActions
        membership={row.original}
        onEdit={onEdit}
        actions={actions}
        companyId={companyId}
      />
    ),
  },
]
