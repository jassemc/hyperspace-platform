"use client"

import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import { NoValue } from "@/components/stacked-label"
import { Button } from "@/components/ui/button"
import type { ColumnDef } from "@tanstack/react-table"
import type { MembershipDto, MembershipStatus, PlanKind } from "@/lib/service/HsService"
import { ArrowUpDown } from "lucide-react"
import { formatDate, formatPriceHt, todayInTunis } from "@/lib/format"
import { cn } from "@/lib/utils"
import { companyPath } from "../companies/[id]/company-route"
import { memberPath } from "../members/[id]/member-route"
import { paid } from "@/app/space/plan/plan-words"
import { roomUrl } from "@/lib/navigation-config"
import { membershipPath } from "./[id]/membership-route"
import { MEMBERSHIP_STATUS_TONES, MEMBERSHIP_STATUS_LABELS } from "./membership-status"
import { MembershipRowActions } from "./membership-row-actions"
import { membershipSnapshot } from "./membership-snapshot"
import { membershipValue, valueBreakdown } from "./membership-value"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
  onEdit: (membership: MembershipDto) => void
}

export const createColumns = ({
  onEdit,
  hideCustomer = false,
}: ColumnsProps): ColumnDef<MembershipDto>[] => {
  // Only the memberships page stacks its rows; a member's page keeps its own columns.
  const none = hideCustomer ? <span className="text-muted-foreground">-</span> : <NoValue />
  // Sorts the rows of this page only, which misleads in a list of many pages.
  const sortable = (label: string): ColumnDef<MembershipDto>["header"] =>
    hideCustomer
      ? ({ column }) => (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
            {label}
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      : label
  const columns: ColumnDef<MembershipDto>[] = [
  {
    accessorKey: "name",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    header: sortable("Membership"),
    cell: ({ row }) => {
      const membership = row.original
      const planName = membership.plan?.name
      return (
        <div className="flex flex-col">
          <RowLink href={membershipPath(membership.id)} className={hideCustomer ? undefined : "text-base"}>
            {membership.name}
          </RowLink>
          {planName && (hideCustomer || planName !== membership.name) && <span className="text-xs text-muted-foreground">{planName}</span>}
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
      if (!value) return none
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
    meta: { stacked: "col-start-1 row-start-4 min-w-0" },
    cell: ({ row }) => {
      const resources = row.original.resources ?? []
      if (resources.length === 0) return none
      return (
        <div className="flex flex-col items-start">
          {resources.map(({ id, name, startsAt, typeSlug }) => (
            <span key={`${id}-${startsAt}`}>
              <RowLink href={roomUrl(id, typeSlug)} className="font-normal">
                {name}
              </RowLink>
              {startsAt > todayInTunis() && (
                <span className="text-xs text-muted-foreground"> from {formatDate(startsAt)}</span>
              )}
            </span>
          ))}
        </div>
      )
    },
  },
  {
    accessorKey: "startsAt",
    header: "Term",
    meta: { stacked: "col-start-1 row-start-3" },
    cell: ({ row }) => {
      const membership = row.original
      return (
        <div className="flex flex-col">
          <span>{formatDate(membership.startsAt)}</span>
          <span className="text-xs text-muted-foreground">
            {membership.endsAt ? `until ${formatDate(membership.endsAt)}` : "open-ended"}
          </span>
          {!hideCustomer && membership.cancelledAt && (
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
    header: sortable("Price (HT)"),
    cell: ({ row }) => {
      // Shared with the membership page, so the two cannot disagree.
      const value = membershipValue(row.original)
      if (value.planListHt === null) {
        return none
      }
      const breakdown = valueBreakdown(value)
      const { plan } = membershipSnapshot(row.original)
      return (
        <div className={cn("flex flex-col", !hideCustomer && "@max-2xl:items-end @max-2xl:text-right")}>
          <span>{formatPriceHt(value.totalHt)}</span>
          {!hideCustomer && plan?.kind && (
            <span className="text-xs text-muted-foreground">
              {paid({ kind: plan.kind as PlanKind, cycleMonths: plan.cycleMonths })}
            </span>
          )}
          {breakdown && (
            <span
              className={cn(
                "text-xs text-muted-foreground",
                // The page has a customer column too: let the sum wrap.
                !hideCustomer && "max-w-52 whitespace-normal @max-2xl:max-w-40"
              )}
            >
              {breakdown}
            </span>
          )}
        </div>
      )
    },
  },
  {
    id: "discount",
    accessorFn: (membership) => membership.discount?.code ?? "",
    header: "Discount",
    cell: ({ row }) => {
      const code = row.getValue<string>("discount")
      if (!code) return none
      return <span><code className="rounded bg-muted px-1 text-xs">{code}</code></span>
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const value = row.getValue<MembershipStatus>("status")
      if (!value) return none
      return (
        <StatusTag tone={MEMBERSHIP_STATUS_TONES[value] ?? "off"}>
          {MEMBERSHIP_STATUS_LABELS[value] ?? value}
        </StatusTag>
      )
    },
  },
  {
    accessorKey: "cancelledAt",
    header: "Cancelled",
    cell: ({ row }) => {
      const value = row.getValue<string | null>("cancelledAt")
      return value ? <span>{formatDate(value)}</span> : none
    },
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => <span>{formatDate(row.getValue<string>("createdAt"))}</span>,
  },
  {
    id: "actions",
    meta: { className: hideCustomer ? undefined : "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    header: hideCustomer ? "Actions" : () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <MembershipRowActions membership={row.original} onEdit={onEdit} rowOpens={!hideCustomer} />
    ),
  },
  ]
  const left = hideCustomer ? ["customer", "resources"] : ["discount", "cancelledAt", "createdAt"]
  return columns.filter((column) => !left.includes(column.id ?? ("accessorKey" in column ? String(column.accessorKey) : "")))
}
