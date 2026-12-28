"use client"

import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { CompanyDto, CompanyStatus } from "@/lib/service/HsService"
import type { ColumnDef } from "@tanstack/react-table"
import { ArrowUpDown } from "lucide-react"
import { formatDate } from "@/lib/format"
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
 * often blank, and a column for every one pushed the table off the screen.
 */
export const createColumns = ({ onEdit }: ColumnsProps): ColumnDef<CompanyDto>[] => [
  {
    id: "name",
    accessorKey: "name",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="-ml-3 px-3"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Company
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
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
    id: "contact",
    accessorFn: (company) => [company.email, company.phone].filter(Boolean).join(" "),
    header: "Contact",
    meta: { stacked: "col-start-1 row-start-2 min-w-0" },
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
    accessorKey: "taxId",
    header: "Tax ID",
    meta: { stacked: "col-start-1 row-start-4" },
    cell: ({ row }) => {
      const value = row.getValue<string | null>("taxId")
      return value ? <span><StackedLabel>Tax ID</StackedLabel>{value}</span> : <NoValue />
    },
  },
  {
    accessorKey: "tags",
    header: "Tags",
    meta: { stacked: "col-start-1 row-start-3" },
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
