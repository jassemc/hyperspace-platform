"use client"

import type { ReactNode } from "react"
import { listTab } from "@/components/list-button"
import { NativeSelect } from "@/components/ui/native-select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useCalendarAddress } from "./use-calendar-address"

/** Which rooms the calendar shows: one kind, and one location where there are several. */
export function CalendarFilters({
  types,
  typeId,
  locations,
  locationId,
  children,
}: Readonly<{
  types: { id: string; name: string }[]
  typeId?: string
  /** Rooms of two locations never share a calendar. */
  locations: { id: string; name: string }[]
  locationId?: string
  /** More buttons, at the end of the line. */
  children?: ReactNode
}>) {
  const { go, loading } = useCalendarAddress()

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
      {types.length > 1 && (
        <Tabs
          value={typeId ?? "all"}
          onValueChange={(value) => go({ resourceTypeId: value === "all" ? null : value, booking: null })}
          className="max-w-full"
        >
          <TabsList aria-label="Kind of room" className="h-auto max-w-full justify-start gap-2 overflow-x-auto bg-transparent p-0">
            <TabsTrigger value="all" disabled={loading} className={listTab}>
              All rooms
            </TabsTrigger>
            {types.map((type) => (
              <TabsTrigger key={type.id} value={type.id} disabled={loading} className={listTab}>
                {type.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {locations.length > 1 && (
          <NativeSelect
            aria-label="Location"
            className="h-11 rounded-lg md:text-base"
            value={locationId ?? ""}
            disabled={loading}
            // A room belongs to one location only, and so does the open booking.
            onChange={(event) => go({ locationId: event.target.value, resourceId: null, booking: null })}
          >
            {!locationId && <option value="">Choose a location</option>}
            {locations.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
        )}
        {children}
      </div>
    </div>
  )
}
