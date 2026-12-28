"use client"

import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import { NoValue } from "@/components/stacked-label"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import type { ColumnDef } from "@tanstack/react-table"
import type { InvoiceDto, InvoiceStatus } from "@/lib/service/HsService"
import { formatDate, formatPriceHt, todayInTunis } from "@/lib/format"
import { dueWords } from "@/components/record/account"
import { INVOICE_STATUS_TONES, INVOICE_STATUS_LABELS } from "./invoice-status"
import { leftToPay } from "./left-to-pay"
import { InvoiceRowMenu } from "./invoice-row-menu"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
}

export const createColumns = ({
  hideCustomer = false,
}: ColumnsProps): ColumnDef<InvoiceDto>[] => {
  // Stacked, the customer takes the second line and moves the rest down.
  const [second, third] = hideCustomer ? ["row-start-2", "row-start-3"] : ["row-start-3", "row-start-4"]
  const columns: ColumnDef<InvoiceDto>[] = [
  {
    accessorKey: "number",
    header: "Number",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => (
      <RowLink
        href={`/billing/invoices/${row.original.id}`}
        className="text-base"
      >
        {row.original.number ?? "Draft invoice"}
      </RowLink>
    ),
  },
  {
    id: "billedTo",
    // An invoice is billed to a member XOR a company.
    accessorFn: (invoice) => invoice.companyName ?? invoice.memberName ?? "",
    header: "Billed to",
    meta: { stacked: "col-span-2 row-start-2 min-w-0" },
    cell: ({ row }) => {
      const { companyId, memberId } = row.original
      const name = row.getValue<string>("billedTo")
      const href = companyId ? companyPath(companyId) : memberId ? memberPath(memberId) : null
      if (!name) return <NoValue />
      return href ? <RowLink href={href} className="font-normal">{name}</RowLink> : <span>{name}</span>
    },
  },
  {
    accessorKey: "issuedAt",
    header: "Dates",
    meta: { stacked: `col-start-1 ${second}` },
    cell: ({ row }) => {
      const invoice = row.original
      return (
        <div className="flex flex-col">
          <span>{formatDate(invoice.issuedAt)}</span>
          <span className="text-xs text-muted-foreground">due {formatDate(invoice.dueAt)}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "totalTtc",
    header: "Total",
    meta: { stacked: `col-start-1 ${third}` },
    cell: ({ row }) => {
      const invoice = row.original
      return (
        <div className="flex flex-col">
          <span>{formatPriceHt(invoice.totalTtc)}</span>
          <span className="text-xs text-muted-foreground">
            {formatPriceHt(invoice.totalHt)} HT + {formatPriceHt(invoice.totalVat)} VAT
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "paid",
    header: "Paid",
    meta: { stacked: `col-start-2 ${third} justify-self-end @max-2xl:text-right` },
    cell: ({ row }) => {
      const invoice = row.original
      const outstanding = leftToPay(invoice)
      return (
        <div className="flex flex-col">
          <span>
            {formatPriceHt(invoice.paid)}
            <span className="hidden @max-2xl:inline"> paid</span>
          </span>
          {outstanding > 0 && (
            <span className="text-xs text-muted-foreground">{formatPriceHt(outstanding)} left</span>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { stacked: `col-start-2 ${second} justify-self-end` },
    cell: ({ row }) => {
      const value = row.getValue<InvoiceStatus>("status")
      if (row.original.totalTtc > 0 && dueWords(row.original, todayInTunis()).late) {
        return <StatusTag tone="bad">Overdue</StatusTag>
      }
      return (
        <StatusTag tone={INVOICE_STATUS_TONES[value] ?? "off"}>
          {INVOICE_STATUS_LABELS[value] ?? value}
        </StatusTag>
      )
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => <InvoiceRowMenu invoice={row.original} />,
  },
  ]
  return columns.filter((column) => !(hideCustomer && column.id === "billedTo"))
}
