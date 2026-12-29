"use client"

import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import { NoValue } from "@/components/stacked-label"
import type { ColumnDef } from "@tanstack/react-table"
import type { MembershipDto, MembershipStatus, PlanKind } from "@/lib/service/HsService"
import { businessToday, formatDate, formatPriceHt } from "@/lib/format"
import { companyPath } from "../companies/[id]/company-route"
import { memberPath } from "../members/[id]/member-route"
import { paid } from "@/app/space/plan/plan-words"
import { roomUrl } from "@/lib/navigation-config"
import { membershipPath } from "./[id]/membership-route"
import { dueRenewal } from "./membership-dates"
import { MEMBERSHIP_STATUS_TONES, MEMBERSHIP_STATUS_LABELS } from "./membership-status"
import { MembershipRowActions } from "./membership-row-actions"
import { membershipSnapshot } from "./membership-snapshot"
import { membershipValue, valueBreakdown } from "./membership-value"
import type { MembershipActions } from "./use-membership-mutations"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
  onEdit: (membership: MembershipDto) => void
  actions?: MembershipActions
  /** The company whose page this is. */
  companyId?: string
}

export const createColumns = ({
  onEdit,
  hideCustomer = false,
  actions,
  companyId,
}: ColumnsProps): ColumnDef<MembershipDto>[] => {
  const columns: ColumnDef<MembershipDto>[] = [
  {
    accessorKey: "name",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    header: "Membership",
    cell: ({ row }) => {
      const membership = row.original
      const planName = membership.plan?.name
      return (
        <div className="flex flex-col">
          <RowLink href={membershipPath(membership.id)} className="text-base">
            {membership.name}
          </RowLink>
          {planName && planName !== membership.name && <span className="text-xs text-muted-foreground">{planName}</span>}
        </div>
      )
    },
  },
  {
    id: "customer",
    // A membership belongs to a member XOR a company.
    accessorFn: (membership) => membership.member?.fullName ?? membership.company?.name ?? "",
    header: "Customer",
    meta: { stacked: "col-start-1 row-start-2 min-w-0" },
    cell: ({ row }) => {
      const membership = row.original
      const value = row.getValue<string>("customer")
      if (!value) return <NoValue />
      return (
        <div className="flex flex-col">
          <RowLink
            href={membership.member ? memberPath(membership.member.id) : companyPath(membership.companyId!)}
            className="font-normal"
          >
            {value}
          </RowLink>
          <span className="text-xs text-muted-foreground">
            {membership.companyId ? "Company" : "Member"}
          </span>
        </div>
      )
    },
  },
  {
    id: "resources",
    header: "Room or desk",
    meta: { stacked: hideCustomer ? "col-start-1 row-start-3 min-w-0" : "col-start-1 row-start-4 min-w-0" },
    cell: ({ row }) => {
      // Given twice, now and again later, it is still one room.
      const resources = [...new Map(row.original.resources?.map((resource) => [resource.id, resource])).values()]
      if (resources.length === 0) return <NoValue />
      return (
        <div className="flex flex-col items-start">
          {resources.map(({ id, name, typeSlug }) => (
            <RowLink key={id} href={roomUrl(id, typeSlug)} className="font-normal">
              {name}
            </RowLink>
          ))}
        </div>
      )
    },
  },
  {
    accessorKey: "startsAt",
    header: "Term",
    meta: { stacked: hideCustomer ? "col-start-1 row-start-2" : "col-start-1 row-start-3" },
    cell: ({ row }) => {
      const membership = row.original
      const renewal = dueRenewal(membership, businessToday())
      return (
        <div className="flex flex-col">
          <span>{formatDate(membership.startsAt)}</span>
          <span className="text-xs text-muted-foreground">
            {membership.endsAt ? `until ${formatDate(membership.endsAt)}` : "open-ended"}
          </span>
          {renewal && <span className="text-xs font-semibold text-soon">{renewal}</span>}
          {membership.cancelledAt && (
            <span className="text-xs text-muted-foreground">cancelled {formatDate(membership.cancelledAt)}</span>
          )}
        </div>
      )
    },
  },
  {
    id: "priceHt",
    accessorFn: (membership) => membershipValue(membership).totalHt,
    meta: { stacked: "col-start-2 row-start-3 justify-self-end" },
    header: "Price (HT)",
    cell: ({ row }) => {
      // Shared with the membership page, so the two cannot disagree.
      const value = membershipValue(row.original)
      if (value.planListHt === null) {
        return <NoValue />
      }
      const breakdown = valueBreakdown(value)
      const { plan } = membershipSnapshot(row.original)
      return (
        <div className={"flex flex-col @max-2xl:items-end @max-2xl:text-right"}>
          <span>{formatPriceHt(value.totalHt)}</span>
          {plan?.kind && (
            <span className="text-xs text-muted-foreground">
              {paid({ kind: plan.kind as PlanKind, cycleMonths: plan.cycleMonths })}
            </span>
          )}
          {breakdown && (
            <span
              className="max-w-52 text-xs whitespace-normal text-muted-foreground @max-2xl:max-w-40"
            >
              {breakdown}
            </span>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const value = row.getValue<MembershipStatus>("status")
      if (!value) return <NoValue />
      return (
        <StatusTag tone={MEMBERSHIP_STATUS_TONES[value] ?? "off"}>
          {MEMBERSHIP_STATUS_LABELS[value] ?? value}
        </StatusTag>
      )
    },
  },
  {
    id: "actions",
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <MembershipRowActions membership={row.original} onEdit={onEdit} actions={actions} companyId={companyId} />
    ),
  },
  ]
  return columns.filter((column) => !(hideCustomer && column.id === "customer"))
}
