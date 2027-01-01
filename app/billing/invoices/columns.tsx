"use client"

import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import { NoValue } from "@/components/stacked-label"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import type { ColumnDef } from "@tanstack/react-table"
import type { StaffRole } from "@/lib/auth/staff-role"
import type { InvoiceDto } from "@/lib/service/HsService"
import { formatDate, formatExactTtc, formatPriceHt, todayInTunis } from "@/lib/format"
import { canRecordRefund, invoiceStatusTag, isCreditNote, owedBack } from "./credit-note"
import { autoRenewalTag, invoiceTitle } from "./invoice-actions"
import { leftToPay } from "./left-to-pay"
import { InvoiceRowMenu } from "./invoice-row-menu"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
  /** The list of tickets, which are always paid in full: no Paid column. */
  tickets?: boolean
  /** Decides what a row's menu offers. */
  role: StaffRole | null
}

export const createColumns = ({
  hideCustomer = false,
  tickets = false,
  role,
}: ColumnsProps): ColumnDef<InvoiceDto>[] => {
  // Stacked, the customer takes the second line and moves the rest down.
  const [second, third] = hideCustomer ? ["row-start-2", "row-start-3"] : ["row-start-3", "row-start-4"]
  const columns: ColumnDef<InvoiceDto>[] = [
  {
    accessorKey: "number",
    header: "Number",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const renewalTag = autoRenewalTag(row.original)
      return (
        <div className="flex flex-col items-start gap-1">
          <RowLink href={`/billing/invoices/${row.original.id}`} className="text-base">
            {invoiceTitle(row.original)}
          </RowLink>
          {renewalTag && <StatusTag tone="plain" className="px-2 text-xs">{renewalTag}</StatusTag>}
        </div>
      )
    },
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
    header: tickets ? "Date" : "Dates",
    meta: { stacked: `col-start-1 ${second}` },
    cell: ({ row }) => {
      const invoice = row.original
      return (
        <div className="flex flex-col">
          <span>{formatDate(invoice.issuedAt ?? invoice.createdAt)}</span>
          {invoice.kind !== "ticket" && !invoice.replacedBy && (
            <span className="text-xs text-muted-foreground">due {formatDate(invoice.dueAt)}</span>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "totalTtc",
    header: "Total",
    meta: { stacked: `col-start-1 ${third}` },
    cell: ({ row }) => <span>{formatExactTtc(row.original.totalTtc)}</span>,
  },
  {
    accessorKey: "paid",
    header: "Paid",
    meta: { stacked: `col-start-2 ${third} justify-self-end @max-2xl:text-right` },
    cell: ({ row }) => {
      const invoice = row.original
      // The money, like the lines, is on the document that took over.
      if (invoice.replacedBy) return <NoValue />
      const outstanding = leftToPay(invoice)
      if (isCreditNote(invoice)) {
        return (
          <div className="flex flex-col">
            <span>{formatPriceHt(invoice.refunded)} refunded</span>
            {canRecordRefund(invoice) && (
              <span className="text-xs text-muted-foreground">{formatPriceHt(owedBack(invoice))} to give back</span>
            )}
          </div>
        )
      }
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
      const { label, tone } = invoiceStatusTag(row.original, todayInTunis())
      const { replacedBy } = row.original
      if (!replacedBy) return <StatusTag tone={tone}>{label}</StatusTag>
      return (
        <div className="flex flex-col items-start gap-1 @max-2xl:items-end">
          <StatusTag tone={tone}>{label}</StatusTag>
          <span className="text-xs text-muted-foreground">
            by <RowLink href={`/billing/invoices/${replacedBy.id}`}>{replacedBy.number}</RowLink>
          </span>
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => <InvoiceRowMenu invoice={row.original} role={role} />,
  },
  ]
  return columns.filter(
    (column) =>
      !(hideCustomer && column.id === "billedTo") && !(tickets && "accessorKey" in column && column.accessorKey === "paid"),
  )
}
