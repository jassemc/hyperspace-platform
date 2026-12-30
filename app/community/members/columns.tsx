"use client"

import type { ReactNode } from "react"
import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { Badge } from "@/components/ui/badge"
import type { MemberDto, MemberStatus } from "@/lib/service/HsService"
import type { ColumnDef } from "@tanstack/react-table"
import { formatDate, formatEnumLabel } from "@/lib/format"
import { MEMBER_STATUS_TONES, MEMBER_STATUS_LABELS } from "./member-status"
import { MemberRowActions } from "./member-row-actions"
import { CurrentPlans } from "../current-plans"
import { companyPath } from "../companies/[id]/company-route"
import { memberPath } from "./[id]/member-route"

interface ColumnsProps {
  onEdit: (member: MemberDto) => void
  /** The company page has its own menu, with moving and taking out. */
  actions?: (member: MemberDto) => ReactNode
  /** On a company's page, where every row is its own. What they do for it goes under their name. */
  hideCompany?: boolean
}

function Roles({ member }: Readonly<{ member: MemberDto }>) {
  if (!member.isBillingPerson && !member.isContactPerson) return null
  return (
    <span className="flex gap-1 pt-0.5">
      {member.isBillingPerson && (
        <Badge variant="outline" className="text-[10px] font-normal">
          Billing
        </Badge>
      )}
      {member.isContactPerson && (
        <Badge variant="outline" className="text-[10px] font-normal">
          Contact
        </Badge>
      )}
    </span>
  )
}

/**
 * Each column answers one question: who (name + segment), what they pay for,
 * how to reach them, who employs them, where they stand and since when. Email and phone share a cell — either is often blank — and the
 * company is named once, in its own column.
 */
export const createColumns = ({ onEdit, actions, hideCompany = false }: ColumnsProps): ColumnDef<MemberDto>[] => {
  const columns: ColumnDef<MemberDto>[] = [
  {
    id: "name",
    accessorKey: "fullName",
    header: "Person",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const member = row.original
      return (
        <div className="flex flex-col">
          {/* The name opens the member page — the row's most common action,
              one click instead of a trip through the "⋯" menu. */}
          <RowLink href={memberPath(member.id)} className="text-base">
            {member.fullName}
          </RowLink>
          {member.segment && (
            <span className="text-xs capitalize text-muted-foreground">
              {formatEnumLabel(member.segment)}
            </span>
          )}
          {hideCompany && <Roles member={member} />}
        </div>
      )
    },
  },
  {
    id: "plan",
    header: "Plan",
    meta: { stacked: "col-start-1 row-start-2 min-w-0" },
    cell: ({ row }) => <CurrentPlans plans={row.original.currentPlans} row="member" />,
  },
  {
    id: "contact",
    accessorFn: (member) => [member.email, member.phone].filter(Boolean).join(" "),
    header: "Contact",
    meta: { stacked: "col-start-1 row-start-3 min-w-0" },
    cell: ({ row }) => {
      const { email, phone } = row.original
      if (!email && !phone) return <NoValue />
      return (
        <div className="flex flex-col">
          {email && (
            <a href={`mailto:${email}`} className="text-primary hover:underline">
              {email}
            </a>
          )}
          {phone && (
            <a
              href={`tel:${phone.replace(/\s+/g, "")}`}
              className={email ? "text-xs text-muted-foreground hover:underline" : "text-primary hover:underline"}
            >
              {phone}
            </a>
          )}
        </div>
      )
    },
  },
  {
    id: "company",
    accessorFn: (member) => (member.companyId ? member.company?.name ?? "" : ""),
    header: "Company",
    meta: { stacked: "col-start-1 row-start-4 min-w-0" },
    cell: ({ row }) => {
      const member = row.original
      if (!member.companyId) return <NoValue />
      return (
        <div className="flex flex-col items-start">
          <RowLink href={companyPath(member.companyId)} className="font-normal">
            {row.getValue<string>("company") || "Unknown company"}
          </RowLink>
          <Roles member={member} />
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const value = row.getValue<MemberStatus>("status")
      if (!value) return <NoValue />

      return (
        <StatusTag tone={MEMBER_STATUS_TONES[value] ?? "off"}>
          {MEMBER_STATUS_LABELS[value] ?? formatEnumLabel(value)}
        </StatusTag>
      )
    },
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    meta: { stacked: "col-start-2 row-start-3 justify-self-end" },
    cell: ({ row }) => <span><StackedLabel>Since</StackedLabel>{formatDate(row.getValue<string>("createdAt"))}</span>,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => (
      actions?.(row.original) ?? <MemberRowActions member={row.original} onEdit={onEdit} />
    ),
  },
  ]
  return columns.filter((column) => !(hideCompany && column.id === "company"))
}
