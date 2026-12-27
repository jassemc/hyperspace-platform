"use client"

import Image from "next/image"
import type { ColumnDef } from "@tanstack/react-table"
import { ArrowUpDown } from "lucide-react"
import { RowOpener } from "@/components/row-link"
import { Button } from "@/components/ui/button"
import type { ResourceDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { ResourceRowActions } from "./resource-row-actions"
import { RESOURCE_STATUS_CLASSES, RESOURCE_STATUS_LABELS } from "./resource-status"

interface ColumnsProps {
  /** Where the room opens beside the list. */
  hrefFor: (id: string) => string
  canManage: boolean
  onDetails: (resource: ResourceDto) => void
  onEdit: (resource: ResourceDto) => void
  resourceTypeNames?: Record<string, string>
}

/** Said in the panel; a narrow list has no room for it. */
const wideOnly = "@max-2xl:hidden"

export const createColumns = ({
  hrefFor,
  canManage,
  onDetails,
  onEdit,
  resourceTypeNames = {},
}: ColumnsProps): ColumnDef<ResourceDto>[] => [
  {
    id: "photo",
    header: () => <span className="sr-only">Photo</span>,
    enableSorting: false,
    meta: { stacked: wideOnly },
    cell: ({ row }) => {
      const url = row.original.imageUrl
      // Served from a public bucket whose host is unknown at build time.
      if (!url) return <div className="h-10 w-14 rounded border border-dashed bg-muted/40" />
      return (
        <div className="relative h-10 w-14 overflow-hidden rounded border">
          <Image src={url} alt="" fill unoptimized className="object-cover" sizes="56px" />
        </div>
      )
    },
  },
  {
    accessorKey: "name",
    header: ({ column }) => (
      <Button variant="ghost" className="-ml-3" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Name
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    cell: ({ row }) => {
      const { id, name, resourceTypeId, resourceType, hidden, active } = row.original
      const type = resourceTypeNames[resourceTypeId] ?? resourceType?.name
      return (
        <div className="flex flex-col items-start text-base">
          <RowOpener id={id} href={hrefFor(id)} onOpen={() => onDetails(row.original)}>
            {name}
          </RowOpener>
          <span className="text-muted-foreground">
            {[type, hidden && "hidden", !active && "archived"].filter(Boolean).join(", ")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "capacity",
    header: "Seats",
    meta: { stacked: "col-start-1 row-start-2" },
    cell: ({ row }) => (
      <span className="text-base tabular-nums">
        {row.original.capacity}
        <span className="@2xl:hidden"> {row.original.capacity === 1 ? "seat" : "seats"}</span>
      </span>
    ),
  },
  {
    id: "amenities",
    accessorFn: (resource) => (resource.amenities ?? []).map((amenity) => amenity.name).join(", "),
    header: "Comes with",
    meta: { stacked: wideOnly },
    cell: ({ row }) => (
      <span className="line-clamp-2 max-w-72 whitespace-normal">
        {row.getValue<string>("amenities") || <span className="text-muted-foreground">Nothing listed</span>}
      </span>
    ),
  },
  {
    id: "rates",
    accessorFn: (resource) => (resource.rates ?? []).length,
    header: "Prices",
    meta: { stacked: wideOnly },
    cell: ({ row }) => {
      const count = row.getValue<number>("rates")
      return count === 0 ? <span className="text-muted-foreground">None</span> : <span>{count}</span>
    },
  },
  {
    id: "soldUnder",
    accessorFn: (resource) => (resource.targetPlanIds ?? []).length,
    header: "In plans",
    meta: { stacked: wideOnly },
    cell: ({ row }) => {
      const count = row.getValue<number>("soldUnder")
      if (count === 0) return <span className="text-muted-foreground">None</span>
      return <span>{count}</span>
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { stacked: "col-start-2 row-start-2 justify-self-end" },
    cell: ({ row }) => {
      const { status } = row.original
      return (
        <span className={cn("inline-block rounded-md px-2 py-0.5 text-base font-bold", RESOURCE_STATUS_CLASSES[status])}>
          {RESOURCE_STATUS_LABELS[status] ?? "Unknown"}
        </span>
      )
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => (
      <ResourceRowActions resource={row.original} canManage={canManage} onDetails={onDetails} onEdit={onEdit} />
    ),
  },
]
