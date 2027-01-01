"use client"

import { RowOpener } from "@/components/row-link"
import { StatusTag } from "@/components/status-tag"
import type { ColumnDef } from "@tanstack/react-table"
import type { OpportunityDto } from "@/lib/service/HsService"
import { PricePair } from "@/components/price-pair"
import { formatDate } from "@/lib/format"
import { OPPORTUNITY_STAGE_LABELS, OPPORTUNITY_STAGE_TONES, opportunityValue } from "./opportunity-meta"
import { RequestedAs, Wants } from "./opportunity-parts"
import { OpportunityRowActions } from "./opportunity-row-actions"

interface ColumnsProps {
  /** Where the opportunity opens beside the list. */
  hrefFor: (id: string) => string
  onOpen: (opportunity: OpportunityDto) => void
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
  onLose: (opportunity: OpportunityDto, focusBack: () => void) => void
}

export const createColumns = ({
  hrefFor,
  onOpen,
  onEdit,
  onConvert,
  onLose,
}: ColumnsProps): ColumnDef<OpportunityDto>[] => [
  {
    id: "member",
    header: "Customer",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => (
      <div className="flex flex-col items-start text-base">
        <RowOpener id={row.original.id} href={hrefFor(row.original.id)} onOpen={() => onOpen(row.original)}>
          {row.original.member?.fullName || "Unnamed customer"}
        </RowOpener>
        <span className="text-muted-foreground">
          <RequestedAs opportunity={row.original} />
        </span>
      </div>
    ),
  },
  {
    id: "requested",
    header: "Wants",
    meta: { className: "whitespace-normal", stacked: "col-start-1 row-start-2 min-w-0" },
    cell: ({ row }) => <Wants opportunity={row.original} />,
  },
  {
    id: "expectedValue",
    header: "Worth",
    meta: { className: "text-right", stacked: "col-start-1 row-start-3" },
    cell: ({ row }) => {
      // Shared with the panel, so the two cannot disagree.
      const { total, totalTtc } = opportunityValue(row.original)
      return (
        total === null || totalTtc === null ? (
          <span className="text-base text-muted-foreground">No price yet</span>
        ) : (
          <PricePair ttc={totalTtc} ht={total} className="text-base" />
        )
      )
    },
  },
  {
    accessorKey: "stage",
    header: "Stage",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const { stage } = row.original
      return (
        <StatusTag tone={OPPORTUNITY_STAGE_TONES[stage] ?? "off"}>{OPPORTUNITY_STAGE_LABELS[stage] ?? stage}</StatusTag>
      )
    },
  },
  {
    accessorKey: "createdAt",
    header: "Came in",
    meta: { stacked: "col-start-2 row-start-3 justify-self-end" },
    cell: ({ row }) => (
      <span className="text-base text-muted-foreground tabular-nums">{formatDate(row.original.createdAt)}</span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => <OpportunityRowActions opportunity={row.original} onEdit={onEdit} onConvert={onConvert} onLose={onLose} />,
  },
]
