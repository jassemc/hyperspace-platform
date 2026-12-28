"use client"

import { StatusTag } from "@/components/status-tag"
import { RowLink } from "@/components/row-link"
import type { ColumnDef } from "@tanstack/react-table"
import type { InvoiceDto, InvoiceStatus } from "@/lib/service/HsService"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FileText, Download } from "lucide-react"
import { formatDate, formatPriceHt, todayInTunis } from "@/lib/format"
import { dueWords } from "@/components/record/account"
import { INVOICE_STATUS_TONES, INVOICE_STATUS_LABELS } from "./invoice-status"
import { leftToPay } from "./left-to-pay"
import { InvoiceActionButtons } from "./invoice-actions-buttons"
import { InvoiceRowMenu } from "./invoice-row-menu"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
  /** One menu a row instead of buttons, and a late invoice says so. */
  framed?: boolean
}

export const createColumns = ({
  hideCustomer = false,
  framed = false,
}: ColumnsProps): ColumnDef<InvoiceDto>[] => {
  const columns: ColumnDef<InvoiceDto>[] = [
  {
    accessorKey: "number",
    header: "Number",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => (
      <RowLink
        href={`/billing/invoices/${row.original.id}`}
        className={framed ? "text-base" : undefined}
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
    cell: ({ row }) => {
      const value = row.getValue<string>("billedTo")
      return value ? <span>{value}</span> : <span className="text-muted-foreground">-</span>
    },
  },
  {
    accessorKey: "issuedAt",
    header: "Dates",
    meta: { stacked: "col-start-1 row-start-2" },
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
    meta: { stacked: "col-start-1 row-start-3" },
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
    meta: { stacked: "col-start-2 row-start-3 justify-self-end @max-2xl:text-right" },
    cell: ({ row }) => {
      const invoice = row.original
      const outstanding = leftToPay(invoice)
      return (
        <div className="flex flex-col">
          <span>
            {formatPriceHt(invoice.paid)}
            {framed && <span className="hidden @max-2xl:inline"> paid</span>}
          </span>
          {outstanding > 0 && (
            <span className="text-xs text-muted-foreground">{formatPriceHt(outstanding)} left</span>
          )}
        </div>
      )
    },
  },
  {
    id: "charges",
    accessorFn: (invoice) => (invoice.charges ?? []).length,
    header: "Lines",
    cell: ({ row }) => <span className="tabular-nums">{(row.original.charges ?? []).length}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const value = row.getValue<InvoiceStatus>("status")
      if (framed && row.original.totalTtc > 0 && dueWords(row.original, todayInTunis()).late) {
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
    header: framed ? () => <span className="sr-only">Actions</span> : "Actions",
    meta: { className: framed ? "text-right" : undefined, stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => {
      const invoice = row.original
      const outstanding = leftToPay(invoice)
      if (framed) return <InvoiceRowMenu invoice={invoice} />
      return (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild title="Open and print">
            <Link href={`/billing/invoices/${invoice.id}`}>
              <FileText className="h-4 w-4" />
              <span className="sr-only">Open invoice</span>
            </Link>
          </Button>
          {/* The API renders the PDF; this is a plain link so the browser saves it. */}
          <Button variant="outline" size="sm" asChild title="Download PDF">
            <a href={`/api/invoices/${invoice.id}/download`}>
              <Download className="h-4 w-4" />
              <span className="sr-only">Download PDF</span>
            </a>
          </Button>
          <InvoiceActionButtons
            invoiceId={invoice.id}
            invoiceNumber={invoice.number}
            outstanding={outstanding}
            canPay={invoice.status === "sent" && outstanding > 0}
            canVoid={invoice.status !== "void" && invoice.status !== "paid"}
          />
        </div>
      )
    },
  },
  ]
  return columns.filter((column) => !(hideCustomer && column.id === "billedTo") && !(framed && column.id === "charges"))
}
