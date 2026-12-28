"use client"

import { RowButton } from "@/components/row-link"
import type { ColumnDef } from "@tanstack/react-table"
import type { CreditTransactionDto } from "@/lib/service/HsService"
import { formatDate, formatEnumLabel } from "@/lib/format"
import { apiName, apiString } from "@/lib/api-value"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { CreditAmount } from "@/components/credit-amount"
import { creditReason } from "@/components/record/account"
import { CreditRowMenu } from "./credit-row-menu"

interface ColumnsProps {
  onEdit: (credit: CreditTransactionDto) => void
  resourceTypeNames?: Record<string, string>
}

export const createColumns = ({
  onEdit,
  resourceTypeNames = {},
}: ColumnsProps): ColumnDef<CreditTransactionDto>[] => [
  {
    accessorKey: "creditType",
    header: "Type",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => (
      <RowButton className="text-base capitalize" onClick={() => onEdit(row.original)}>
        {formatEnumLabel(row.getValue<string>("creditType"))}
      </RowButton>
    ),
  },
  {
    accessorKey: "delta",
    header: "Amount",
    meta: { stacked: "col-start-1 row-start-2" },
    cell: ({ row }) => <CreditAmount delta={row.getValue<number>("delta")} />,
  },
  {
    id: "scope",
    accessorFn: (credit) => apiName(credit.resourceTypeId, resourceTypeNames) ?? "",
    header: "Room type",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const value = row.getValue<string>("scope")
      return value ? (
        <span>{value}</span>
      ) : (
        <span className="text-muted-foreground">Any resource type</span>
      )
    },
  },
  {
    accessorKey: "occurredAt",
    header: "Date",
    meta: { stacked: "col-start-1 row-start-3" },
    cell: ({ row }) => <span>{formatDate(row.getValue<string>("occurredAt"))}</span>,
  },
  {
    accessorKey: "expiresAt",
    header: "Expires",
    meta: { stacked: "col-start-2 row-start-3 justify-self-end" },
    cell: ({ row }) => {
      const value = row.getValue<string | null>("expiresAt")
      if (!value) return <span className="text-muted-foreground"><StackedLabel>Expires</StackedLabel>Never</span>
      const expired = new Date(value).getTime() < Date.now()
      return (
        <span className={expired ? "text-muted-foreground line-through" : undefined}>
          <StackedLabel>Expires</StackedLabel>
          {formatDate(value)}
        </span>
      )
    },
  },
  {
    id: "reason",
    accessorFn: (credit) => apiString(credit.reason) ?? "",
    header: "Reason",
    meta: { className: "whitespace-normal", stacked: "col-span-2 row-start-4 min-w-0" },
    cell: ({ row }) => {
      const value = creditReason(row.getValue<string>("reason"))
      return value ? <span className="inline-block text-sm first-letter:uppercase">{value}</span> : <NoValue />
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => {
      const credit = row.original
      // Only grants can be changed; consumption follows a booking or check-in.
      return credit.delta < 0 ? null : <CreditRowMenu credit={credit} onEdit={() => onEdit(credit)} />
    },
  },
]
