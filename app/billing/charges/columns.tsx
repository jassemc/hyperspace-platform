"use client"

import { StatusTag } from "@/components/status-tag"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { RowLink } from "@/components/row-link"
import { NoValue } from "@/components/stacked-label"
import { Badge } from "@/components/ui/badge"
import type { ColumnDef } from "@tanstack/react-table"
import type { ChargeDto } from "@/lib/service/HsService"
import { formatDate, formatEnumLabel, formatHt, formatTtc, formatVatRate } from "@/lib/format"
import { apiString } from "@/lib/api-value"
import { ChargeRowMenu } from "./charge-row-menu"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
}

export const createColumns = ({
  hideCustomer = false,
}: ColumnsProps): ColumnDef<ChargeDto>[] => {
  // Stacked, the customer takes the second line and moves the rest down.
  const [second, third] = hideCustomer ? ["row-start-2", "row-start-3"] : ["row-start-3", "row-start-4"]
  const columns: ColumnDef<ChargeDto>[] = [
  {
    accessorKey: "description",
    header: "Description",
    meta: { className: "whitespace-normal", stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const description = row.getValue<string>("description")
      const code = apiString(row.original.discountCode)
      return (
        <div className="flex flex-col wrap-anywhere">
          <span className="text-base font-bold">{description}</span>
          {code && <span className="text-xs text-muted-foreground">Discount code {code}</span>}
        </div>
      )
    },
  },
  {
    id: "customer",
    // A charge belongs to a member XOR a company.
    accessorFn: (charge) => charge.company?.name ?? charge.member?.fullName ?? "",
    header: "Customer",
    meta: { stacked: "col-span-2 row-start-2 min-w-0" },
    cell: ({ row }) => {
      const { company, member } = row.original
      if (company) return <RowLink href={companyPath(company.id)} className="font-normal">{company.name}</RowLink>
      if (member) return <RowLink href={memberPath(member.id)} className="font-normal">{member.fullName}</RowLink>
      return <NoValue />
    },
  },
  {
    accessorKey: "kind",
    meta: { stacked: `col-start-1 ${second}` },
    header: "Kind",
    cell: ({ row }) => (
      <Badge variant="secondary" className="border-0 capitalize">
        {formatEnumLabel(row.getValue<string>("kind"))}
      </Badge>
    ),
  },
  {
    accessorKey: "amountHt",
    meta: { stacked: `col-start-1 ${third}` },
    header: "Amount",
    cell: ({ row }) => {
      const charge = row.original
      return (
        <div className="flex flex-col">
          <span>{formatTtc(charge.amountHt + charge.vat)}</span>
          <span className="text-xs text-muted-foreground">
            {formatHt(charge.amountHt)} · VAT {formatVatRate(charge.vatRate)}
          </span>
        </div>
      )
    },
  },
  {
    id: "invoiced",
    accessorFn: (charge) => (apiString(charge.invoiceId) ? "invoiced" : "uninvoiced"),
    header: "Invoiced",
    meta: { stacked: `col-start-2 ${second} justify-self-end` },
    cell: ({ row }) => {
      const invoiceId = apiString(row.original.invoiceId)
      const tag = (
        <StatusTag tone={invoiceId ? "good" : "waiting"}>
          {invoiceId ? "Billed" : "To invoice"}
        </StatusTag>
      )
      return invoiceId ? (
        <RowLink href={`/billing/invoices/${invoiceId}`} className="inline-block rounded-full">
          {tag}
        </RowLink>
      ) : (
        tag
      )
    },
  },
  {
    accessorKey: "createdAt",
    meta: { stacked: `col-start-2 ${third} justify-self-end text-muted-foreground` },
    header: "Created",
    cell: ({ row }) => <span>{formatDate(row.getValue<string>("createdAt"))}</span>,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => row.original.editable && (
      // Not every row has one, so it adds nothing to the height of those that do.
      <div className="-my-3"><ChargeRowMenu charge={row.original} /></div>
    ),
  },
  ]
  return columns.filter((column) => !(hideCustomer && column.id === "customer"))
}
