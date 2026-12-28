"use client"

import { RowButton } from "@/components/row-link"
import type { ColumnDef } from "@tanstack/react-table"
import type { CreditTransactionDto } from "@/lib/service/HsService"
import { Button } from "@/components/ui/button"
import { Edit } from "lucide-react"
import { formatDate, formatEnumLabel } from "@/lib/format"
import { apiName, apiString } from "@/lib/api-value"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { creditReason } from "@/components/record/account"
import { CreditRowMenu } from "./credit-row-menu"
import { DeleteCreditButton } from "./delete-credit-button"

interface ColumnsProps {
  onEdit: (credit: CreditTransactionDto) => void
  resourceTypeNames?: Record<string, string>
  /** One menu a row instead of buttons. */
  framed?: boolean
}

export const createColumns = ({
  onEdit,
  resourceTypeNames = {},
  framed = false,
}: ColumnsProps): ColumnDef<CreditTransactionDto>[] => [
  {
    accessorKey: "creditType",
    header: "Type",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => (
      <RowButton className={framed ? "text-base capitalize" : "capitalize"} onClick={() => onEdit(row.original)}>
        {formatEnumLabel(row.getValue<string>("creditType"))}
      </RowButton>
    ),
  },
  {
    accessorKey: "delta",
    header: "Amount",
    meta: { stacked: "col-start-1 row-start-2" },
    cell: ({ row }) => {
      // A grant is positive, a consumption negative.
      const value = row.getValue<number>("delta")
      const isGrant = value >= 0
      return (
        <span
          className={
            isGrant
              ? "tabular-nums text-green-700 dark:text-green-400"
              : "tabular-nums text-red-700 dark:text-red-400"
          }
        >
          {isGrant ? "+" : ""}
          {value}
        </span>
      )
    },
  },
  {
    id: "scope",
    accessorFn: (credit) => apiName(credit.resourceTypeId, resourceTypeNames) ?? "",
    header: framed ? "Room type" : "Scope",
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
    header: framed ? "Date" : "Occurred",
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
    meta: { className: framed ? "whitespace-normal" : undefined, stacked: "col-span-2 row-start-4 min-w-0" },
    cell: ({ row }) => {
      const reason = row.getValue<string>("reason")
      const value = framed ? creditReason(reason) : reason
      return value ? <span className="inline-block text-sm first-letter:uppercase">{value}</span> : <NoValue />
    },
  },
  {
    id: "actions",
    header: framed ? () => <span className="sr-only">Actions</span> : "Actions",
    meta: { className: framed ? "text-right" : undefined, stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => {
      const credit = row.original
      // Only grants are removable; consumption follows a booking or check-in.
      if (credit.delta < 0) return framed ? null : <span className="text-muted-foreground">-</span>
      if (framed) return <CreditRowMenu credit={credit} onEdit={() => onEdit(credit)} />
      return (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(credit)}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-950 dark:border-blue-800"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <DeleteCreditButton
            creditId={credit.id}
            creditLabel={`${credit.delta} ${credit.creditType}`}
          />
        </div>
      )
    },
  },
]
