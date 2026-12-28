"use client"

import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { Badge } from "@/components/ui/badge"
import type { CompanyDto, CompanyStatus } from "@/lib/service/HsService"
import type { ColumnDef } from "@tanstack/react-table"
import { formatDate } from "@/lib/format"
import { CurrentPlans } from "../current-plans"
import { companyPath } from "./[id]/company-route"
import { COMPANY_STATUS_TONES, COMPANY_STATUS_LABELS } from "./company-status"
import { CompanyRowActions } from "./company-row-actions"

interface ColumnsProps {
  onEdit: (company: CompanyDto) => void
}

function formatWebsite(value: string) {
  return value.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

/**
 * Email and phone share a cell and the website sits under the name: each is
 * often blank. The tax ID is only for invoices, so it stays on the company page.
 */
export const createColumns = ({ onEdit }: ColumnsProps): ColumnDef<CompanyDto>[] => [
  {
    id: "name",
    accessorKey: "name",
    meta: { className: "whitespace-normal", stacked: "col-start-1 row-start-1 min-w-0" },
    header: "Company",
    cell: ({ row }) => {
      const { id, name, website } = row.original
      return (
        <div className="flex flex-col items-start">
          <RowLink href={companyPath(id)} className="text-base">
            {name}
          </RowLink>
          {website && (
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:underline"
            >
              {formatWebsite(website)}
            </a>
          )}
        </div>
      )
    },
  },
  {
    id: "plan",
    header: "Plan",
    meta: { className: "whitespace-normal", stacked: "col-start-1 row-start-2 min-w-0" },
    cell: ({ row }) => <CurrentPlans plans={row.original.currentPlans} row="company" />,
  },
  {
    accessorKey: "memberCount",
    header: "Members",
    meta: { stacked: "col-start-1 row-start-4" },
    cell: ({ row }) => {
      const { memberCount } = row.original
      // Zero says something here; an older API that sends none does not.
      if (memberCount === undefined) return <NoValue />
      return <span className="tabular-nums"><StackedLabel>Members</StackedLabel>{memberCount}</span>
    },
  },
  {
    id: "contact",
    accessorFn: (company) => [company.email, company.phone].filter(Boolean).join(" "),
    header: "Contact",
    meta: { stacked: "col-start-1 row-start-3 min-w-0" },
    cell: ({ row }) => {
      const { email, phone } = row.original
      if (!email && !phone) return <NoValue />
      return (
        <div className="flex flex-col">
          {email && <span>{email}</span>}
          {phone && <span className={email ? "text-xs text-muted-foreground" : undefined}>{phone}</span>}
        </div>
      )
    },
  },
  {
    accessorKey: "tags",
    header: "Tags",
    meta: { stacked: "col-start-1 row-start-5" },
    cell: ({ row }) => {
      const tags = row.getValue<string[] | undefined>("tags") ?? []
      if (tags.length === 0) return <NoValue />

      return (
        <div className="flex flex-wrap items-center gap-1">
          {tags.slice(0, 2).map((tag) => (
            <Badge key={tag} variant="secondary" className="border-0 capitalize">
              {tag}
            </Badge>
          ))}
          {tags.length > 2 && (
            <Badge variant="outline">+{tags.length - 2}</Badge>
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
      const value = row.getValue<CompanyStatus>("status")
      return (
        <StatusTag tone={COMPANY_STATUS_TONES[value] ?? "off"}>
          {COMPANY_STATUS_LABELS[value] ?? value}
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
    cell: ({ row }) => <CompanyRowActions company={row.original} onEdit={onEdit} />,
  },
]
