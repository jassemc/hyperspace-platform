"use client"

import { useState } from "react"
import { DataTable, type TableFilter } from "@/components/data-table"
import type {
  BookingDto,
  BookingSource,
  BookingStatsDto,
  BookingStatus,
  CompanyDto,
  MemberDto,
  ResourceDto,
} from "@/lib/service/HsService"
import type { BookingTab } from "./list-view"
import { BookingDetailsDialog } from "./booking-details-dialog"
import { useSelectedBooking } from "./use-selected-booking"
import { useBookingBeside } from "./use-booking-beside"
import { createColumns } from "./columns"
import { BookingFormDialog } from "./booking-form-dialog"
import { BOOKING_PAGE_TABS, BOOKING_STATUS_TABS } from "./booking-status"
import { bookingTotals } from "./totals"
import { formatEnumLabel } from "@/lib/format"

interface BookingTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: BookingDto[] | null
  totalCount?: number
  resources?: ResourceDto[]
  members?: MemberDto[]
  companies?: CompanyDto[]
  timeZone: string
  stats?: BookingStatsDto | null
  activeStatus?: BookingStatus
  /**
   * The tab the Bookings page chose. Set there only: its rows then open
   * beside the list instead of over it.
   */
  tab?: BookingTab
  /** The live number of waiting requests, as in the heading; the other counts are cached. */
  waiting?: number | null
  activeSource?: BookingSource
  activeResourceId?: string
  activeFrom?: string
  activeTo?: string
  /** Creation-time window (#87). */
  activeCreatedFrom?: string
  activeCreatedTo?: string
  /** Member page: every row is theirs, so no Customer column and no filters. */
  hideCustomer?: boolean
  showFilters?: boolean
  /** Forwarded to the create dialog so the customer starts on them. */
  defaultMemberId?: string
  defaultCompanyId?: string
  /** Their name, which the first hundred names may lack. */
  defaultCustomerName?: string
}

export function BookingTable({
  data,
  totalCount,
  resources = [],
  members,
  companies,
  timeZone,
  stats,
  activeStatus,
  tab,
  waiting,
  activeSource,
  activeResourceId,
  activeFrom,
  activeTo,
  activeCreatedFrom,
  activeCreatedTo,
  hideCustomer = false,
  showFilters = true,
  defaultMemberId,
  defaultCompanyId,
  defaultCustomerName,
}: Readonly<BookingTableProps>) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState<BookingDto | null>(null)

  const handleEdit = (booking: BookingDto) => {
    setEditingBooking(booking)
    setIsDrawerOpen(true)
  }

  const handleClose = () => {
    setIsDrawerOpen(false)
    setEditingBooking(null)
  }

  const [dialogBooking, setDialogBooking] = useState<BookingDto | null>(null)
  const selected = useSelectedBooking({ rows: data, tab, enabled: Boolean(tab) })
  const beside = useBookingBeside({ selected, timeZone, onEdit: handleEdit })

  const columns = createColumns({
    onOpen: tab ? (booking) => beside.open(booking.id) : setDialogBooking,
    hrefFor: tab ? selected.hrefFor : undefined,
    onEdit: handleEdit,
    timeZone,
    hideCustomer,
  })

  // The counts cannot follow the "Requested" filter, so none is shown beside it.
  const totals = bookingTotals(activeCreatedFrom || activeCreatedTo ? null : (stats ?? null))
  const countFor = (status: string) => {
    if (status === "upcoming") return undefined
    if (status === "pending" && typeof waiting === "number") return waiting
    return totals.countFor(status)
  }
  const statusTabs = tab ? BOOKING_PAGE_TABS : BOOKING_STATUS_TABS

  const filters: TableFilter[] = [
    {
      key: "resourceId",
      label: "Resource",
      value: activeResourceId,
      options: resources.map((resource) => ({
        value: resource.id,
        label: resource.name,
        count: (stats?.byResource ?? []).find(
          (row) => row.resourceId === resource.id
        )?.count,
      })),
    },
    {
      key: "source",
      label: "Source",
      value: activeSource,
      options: (stats?.bySource ?? []).map((entry) => ({
        value: entry.source,
        label: formatEnumLabel(entry.source),
        count: entry.count,
      })),
    },
    {
      kind: "dateRange",
      label: "Dates",
      fromKey: "from",
      toKey: "to",
      fromValue: activeFrom,
      toValue: activeTo,
      presets: [
        { label: "Today", days: 0 },
        { label: "Last 7 days", days: 7 },
        { label: "Last 30 days", days: 30 },
      ],
    },
    {
      // #87 (O-01): when the request came IN, as opposed to when the
      // room is used. "Last 3 days" on a Monday is the weekend.
      kind: "dateRange",
      label: "Requested",
      fromKey: "createdFrom",
      toKey: "createdTo",
      fromValue: activeCreatedFrom,
      toValue: activeCreatedTo,
      presets: [
        { label: "Today", days: 0 },
        { label: "Last 3 days", days: 3 },
        { label: "Last 7 days", days: 7 },
      ],
    },
  ]

  return (
    <>
      {/* Remount on filter change so pagination is re-read from the URL. */}
      <DataTable
        key={`${tab ?? activeStatus ?? "all"}-${activeResourceId ?? "any"}-${activeSource ?? "any"}-${activeFrom ?? ""}-${activeTo ?? ""}-${activeCreatedFrom ?? ""}-${activeCreatedTo ?? ""}`}
        columns={columns}
        data={data}
        totalCount={totalCount}
        filters={showFilters ? filters : []}
        timeZone={timeZone}
        showStatusTabs
        statusTab={tab}
        statusTabOptions={statusTabs.map((option) => ({
          ...option,
          count: countFor(option.value),
        }))}
        statusAllCount={totals.total}
        emptyText={
          tab === "pending"
            ? "No request is waiting for an answer."
            : tab === "upcoming"
              ? "Nothing is booked ahead."
              : undefined
        }
        serverSearch
        searchPlaceholder={hideCustomer ? "Find a title or note" : "Find a customer, title or note"}
        stacked
        aside={beside.aside}
        selectedRow={tab ? (booking) => booking.id === selected.id : undefined}
      />
      {beside.sheet}
      {dialogBooking && (
        <BookingDetailsDialog
          booking={dialogBooking}
          timeZone={timeZone}
          open
          onOpenChange={(open) => !open && setDialogBooking(null)}
          onEdit={() => {
            setDialogBooking(null)
            handleEdit(dialogBooking)
          }}
        />
      )}
      {/* Mounted only while open, like add-booking-button.tsx and the
          calendar: the form's children fetch their lookups (members,
          companies, availability) in mount effects, so a permanently
          mounted dialog fired those on page load, on every server
          re-render of the table, and again each time an edit closed and
          the key flipped back to "create" — none of it visible. */}
      {isDrawerOpen && (
        <BookingFormDialog
          key={editingBooking?.id || "create"}
          isOpen={isDrawerOpen}
          onClose={handleClose}
          editingBooking={editingBooking}
          resources={resources}
          members={members}
          companies={companies}
          timeZone={timeZone}
          prefill={
            defaultMemberId || defaultCompanyId
              ? { memberId: defaultMemberId, companyId: defaultCompanyId, customerName: defaultCustomerName }
              : undefined
          }
        />
      )}
    </>
  )
}
