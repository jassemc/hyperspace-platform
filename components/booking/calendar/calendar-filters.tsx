"use client"

import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useCalendarAddress } from "./use-calendar-address"

/** Which rooms the calendar shows: one kind, and one location where there are several. */
export function CalendarFilters({
  types,
  typeId,
  locations,
  locationId,
}: Readonly<{
  types: { id: string; name: string }[]
  typeId?: string
  /** Rooms of two locations never share a calendar. */
  locations: { id: string; name: string }[]
  locationId?: string
}>) {
  const { go, loading } = useCalendarAddress()

  return (
    <>
      {locations.length > 1 && (
        <div className="mx-4 mb-3 flex items-center gap-3">
          <Label htmlFor="calendar-location" className="text-base font-bold">
            Location
          </Label>
          <NativeSelect
            id="calendar-location"
            className="h-11 md:text-base"
            value={locationId ?? ""}
            disabled={loading}
            // A room belongs to one location only.
            onChange={(event) => go({ locationId: event.target.value, resourceId: null })}
          >
            {!locationId && <option value="">Choose a location</option>}
            {locations.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      {types.length > 1 && (
        <Tabs
          value={typeId ?? "all"}
          onValueChange={(value) => go({ resourceTypeId: value === "all" ? null : value })}
          className="mx-4 mb-4 overflow-x-auto border-b"
        >
          <TabsList variant="line" aria-label="Kind of room" className="border-b-0 [&_[data-slot=tabs-trigger]]:min-h-11 [&_[data-slot=tabs-trigger]]:text-base">
            <TabsTrigger value="all" disabled={loading}>
              All rooms
            </TabsTrigger>
            {types.map((type) => (
              <TabsTrigger key={type.id} value={type.id} disabled={loading}>
                {type.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
    </>
  )
}
