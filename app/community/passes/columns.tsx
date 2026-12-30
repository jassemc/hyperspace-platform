import type { ColumnDef } from "@tanstack/react-table"
import { RowLink } from "@/components/row-link"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { StatusTag } from "@/components/status-tag"
import { formatDate } from "@/lib/format"
import type { MembershipDto } from "@/lib/service/HsService"
import { companyPath } from "../companies/[id]/company-route"
import { memberPath } from "../members/[id]/member-route"
import { membershipPath } from "../memberships/[id]/membership-route"
import { halfDaysUsed, PASS_PAYMENT } from "./pass-words"

export const columns: ColumnDef<MembershipDto>[] = [
  {
    id: "person",
    accessorFn: ({ member, company }) => member?.fullName ?? company?.name ?? "",
    header: "Person",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const { member, company, name } = row.original
      return (
        <div className="flex flex-col">
          {member ? (
            <RowLink href={memberPath(member.id)} className="text-base">{member.fullName}</RowLink>
          ) : company ? (
            <RowLink href={companyPath(company.id)} className="text-base">{company.name}</RowLink>
          ) : (
            <NoValue />
          )}
          <span className="text-xs text-muted-foreground">{name}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "startsAt",
    header: "Day",
    meta: { stacked: "col-start-1 row-start-2" },
    cell: ({ row }) => formatDate(row.original.startsAt),
  },
  {
    id: "used",
    header: "Half-days",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const { dayPass } = row.original
      if (!dayPass) return <NoValue />
      return <span className="tabular-nums"><StackedLabel>Half-days</StackedLabel>{halfDaysUsed(dayPass)}</span>
    },
  },
  {
    id: "payment",
    header: "Payment",
    meta: { stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => {
      const { dayPass } = row.original
      if (!dayPass) return <NoValue />
      const { label, tone } = PASS_PAYMENT[dayPass.payment]
      return <StatusTag tone={tone}>{label}</StatusTag>
    },
  },
]

/** For the passes of one person: the day comes first, and names the pass. */
export const personColumns: ColumnDef<MembershipDto>[] = [
  {
    accessorKey: "startsAt",
    header: "Day",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const { id, startsAt, name } = row.original
      return (
        <div className="flex flex-col">
          <RowLink href={membershipPath(id)} className="text-base">{formatDate(startsAt)}</RowLink>
          <span className="text-xs text-muted-foreground">{name}</span>
        </div>
      )
    },
  },
  ...columns.slice(2),
]
