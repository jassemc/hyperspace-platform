"use client"

import { StatusTag } from "@/components/status-tag"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { RowLink } from "@/components/row-link"
import { Badge } from "@/components/ui/badge"
import type { ColumnDef } from "@tanstack/react-table"
import type { ChargeDto } from "@/lib/service/HsService"
import { formatDate, formatEnumLabel, formatPriceHt, formatVatRate } from "@/lib/format"
import { apiString } from "@/lib/api-value"

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideCustomer?: boolean
  /** In a framed list the code sits under the description and an invoiced charge links to its invoice. */
  framed?: boolean
}

export const createColumns = ({
  hideCustomer = false,
  framed = false,
}: ColumnsProps): ColumnDef<ChargeDto>[] => {
  const columns: ColumnDef<ChargeDto>[] = [
  {
    accessorKey: "description",
    header: "Description",
    meta: { className: framed ? "whitespace-normal" : undefined, stacked: "col-span-2 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const description = row.getValue<string>("description")
      if (!framed) return <span>{description}</span>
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
    cell: ({ row }) => {
      const { company, member } = row.original
      if (company) return <RowLink href={companyPath(company.id)}>{company.name}</RowLink>
      if (member) return <RowLink href={memberPath(member.id)}>{member.fullName}</RowLink>
      return <span className="text-muted-foreground">-</span>
    },
  },
  {
    accessorKey: "kind",
    meta: { stacked: "col-start-1 row-start-2" },
    header: "Kind",
    cell: ({ row }) => (
      <Badge variant="secondary" className="border-0 capitalize">
        {formatEnumLabel(row.getValue<string>("kind"))}
      </Badge>
    ),
  },
  {
    accessorKey: "amountHt",
    meta: { stacked: "col-start-1 row-start-3" },
    header: "Amount (HT)",
    cell: ({ row }) => {
      const charge = row.original
      return (
        <div className="flex flex-col">
          <span>{formatPriceHt(charge.amountHt)}</span>
          <span className="text-xs text-muted-foreground">
            VAT {formatVatRate(charge.vatRate)} · {formatPriceHt(charge.vat)}
          </span>
        </div>
      )
    },
  },
  {
    id: "invoiced",
    accessorFn: (charge) => (apiString(charge.invoiceId) ? "invoiced" : "uninvoiced"),
    header: "Invoiced",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const invoiceId = apiString(row.original.invoiceId)
      const tag = (
        <StatusTag tone={invoiceId ? "good" : "waiting"}>
          {invoiceId ? "On an invoice" : framed ? "To invoice" : "Uninvoiced"}
        </StatusTag>
      )
      return framed && invoiceId ? (
        <RowLink href={`/billing/invoices/${invoiceId}`} className="inline-block rounded-full">
          {tag}
        </RowLink>
      ) : (
        tag
      )
    },
  },
  {
    id: "code",
    // A discount line names its campaign, and so does the fee line it
    // reduced (backend #55); anything else shows its accounting code. One
    // column, because a row only ever carries one of the two.
    accessorFn: (charge) =>
      apiString(charge.discountCode) ?? apiString(charge.accountingCode) ?? "",
    header: "Code",
    cell: ({ row }) => {
      const discountCode = apiString(row.original.discountCode)
      const value = discountCode ?? apiString(row.original.accountingCode)
      return value ? (
        <code
          className="rounded bg-muted px-1.5 py-0.5 text-xs"
          title={discountCode ? "Discount code" : "Accounting code"}
        >
          {value}
        </code>
      ) : (
        <span className="text-muted-foreground">-</span>
      )
    },
  },
  {
    accessorKey: "createdAt",
    meta: { stacked: "col-start-2 row-start-3 justify-self-end text-muted-foreground" },
    header: "Created",
    cell: ({ row }) => <span>{formatDate(row.getValue<string>("createdAt"))}</span>,
  },
  ]
  return columns.filter((column) => !(hideCustomer && column.id === "customer") && !(framed && column.id === "code"))
}
