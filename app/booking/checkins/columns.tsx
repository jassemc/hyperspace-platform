"use client"

import { StatusTag } from "@/components/status-tag"
import { Badge } from "@/components/ui/badge"
import type { ColumnDef } from "@tanstack/react-table"
import type { CheckinDto, CheckinMethod } from "@/lib/service/HsService"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { RowLink } from "@/components/row-link"
import { StackedLabel } from "@/components/stacked-label"
import { formatDateTime, formatEnumLabel } from "@/lib/format"
import { CheckoutButton } from "./checkout-button"
import { VisitRowMenu } from "./visit-row-menu"

const METHOD_LABELS: Record<CheckinMethod, string> = { qr: "QR code", manual: "Front desk" }

interface ColumnsProps {
  /** Off on a member's own page, where every row is theirs. */
  hideMember?: boolean
  locationNames?: Record<string, string>
  timeZone: string
}

/** Minutes between check-in and check-out, or since check-in when still open. */
function duration(checkin: CheckinDto): string {
  const start = new Date(checkin.checkedInAt).getTime()
  const end = checkin.checkedOutAt ? new Date(checkin.checkedOutAt).getTime() : Date.now()
  if (Number.isNaN(start) || Number.isNaN(end)) return "-"
  const minutes = Math.max(0, Math.round((end - start) / 60000))
  const hours = Math.floor(minutes / 60)
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

export const createColumns = ({
  locationNames = {},
  hideMember = false,
  timeZone,
}: ColumnsProps): ColumnDef<CheckinDto>[] => {
  const columns: ColumnDef<CheckinDto>[] = [
  {
    id: "member",
    // #85 (O-02): the name travels on the row. The lookup map this
    // replaced was built from `members?limit=100`, so anyone outside the
    // first 100 — every recently created member once the base passes
    // 100 — showed as "Unknown".
    accessorFn: (checkin) => checkin.member?.fullName ?? "",
    meta: { stacked: "col-start-1 row-start-1 min-w-0" },
    header: "Person",
    cell: ({ row }) => {
      const { memberId, member } = row.original
      return (
        <RowLink href={memberPath(memberId)} className="text-base">
          {member?.fullName || "Unknown person"}
        </RowLink>
      )
    },
  },
  {
    id: "location",
    accessorFn: (checkin) => locationNames[checkin.locationId] ?? "",
    meta: { stacked: "col-start-1 row-start-3" },
    header: "Location",
    cell: ({ row }) => {
      const value = row.getValue<string>("location")
      return value ? <span>{value}</span> : <span className="text-muted-foreground">-</span>
    },
  },
  {
    accessorKey: "checkedInAt",
    meta: { stacked: hideMember ? "col-start-1 row-start-1" : "col-start-1 row-start-2" },
    header: "Checked in",
    cell: ({ row }) => <span><StackedLabel>In</StackedLabel>{formatDateTime(row.original.checkedInAt, timeZone)}</span>,
  },
  {
    accessorKey: "checkedOutAt",
    meta: { stacked: hideMember ? "col-start-2 row-start-1 justify-self-end" : "col-start-2 row-start-2 justify-self-end" },
    header: "Checked out",
    cell: ({ row }) => {
      const value = row.getValue<string | null>("checkedOutAt")
      return value ? (
        <span><StackedLabel>Out</StackedLabel>{formatDateTime(value, timeZone)}</span>
      ) : (
        <StatusTag tone="good">
          Here now
        </StatusTag>
      )
    },
  },
  {
    id: "duration",
    accessorFn: duration,
    meta: { stacked: "col-start-2 row-start-3 justify-self-end" },
    header: "Duration",
    cell: ({ row }) => <span className="tabular-nums">{row.getValue<string>("duration")}</span>,
  },
  {
    accessorKey: "entitlementUsed",
    meta: { stacked: "col-start-1 row-start-4" },
    header: "Entitlement",
    cell: ({ row }) => (
      <Badge variant="outline" className="font-normal capitalize">
        {formatEnumLabel(row.getValue<string>("entitlementUsed"))}
      </Badge>
    ),
  },
  {
    accessorKey: "method",
    meta: { stacked: "col-start-2 row-start-4 justify-self-end" },
    header: "Method",
    cell: ({ row }) => <span>{METHOD_LABELS[row.original.method]}</span>,
  },
  {
    id: "actions",
    meta: { className: "text-right", stacked: hideMember ? "col-start-2 row-start-5 justify-self-end" : "col-start-2 row-start-1 justify-self-end" },
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const checkin = row.original
      return (
        <div className="flex items-center justify-end gap-1">
          {!checkin.checkedOutAt && <CheckoutButton visit={{ ...checkin, memberName: checkin.member?.fullName || "this person" }} />}
          <VisitRowMenu visit={checkin} timeZone={timeZone} />
        </div>
      )
    },
  },
  ]
  if (!hideMember) return columns
  // Without the member, a visit is known by its day.
  const [, location, checkedIn, ...rest] = columns
  return [checkedIn, location, ...rest]
}
