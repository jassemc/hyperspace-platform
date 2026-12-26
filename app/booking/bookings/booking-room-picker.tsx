"use client"

import { useState } from "react"
import { SearchPicker, type PickerOption } from "@/components/form/search-picker"
import type { ResourceDto } from "@/lib/service/HsService"
import { roomOptions } from "./room-options"

/** Posts `resourceId`. */
export function BookingRoomPicker({
  rooms,
  failed,
  value,
  fallbackName,
  onChange,
  locked,
}: Readonly<{
  rooms: ResourceDto[]
  failed: boolean
  value: string
  /** The name of a room chosen before the list arrived, or missing from it. */
  fallbackName?: string
  onChange: (id: string) => void
  locked?: string
}>) {
  const [term, setTerm] = useState("")
  const chosen: PickerOption | null = value
    ? (roomOptions(rooms, "").find(({ id }) => id === value) ?? { id: value, title: fallbackName ?? "Room", detail: "" })
    : null
  const options = roomOptions(rooms, term)

  const message = () => {
    if (failed) return "The rooms could not be loaded. Close the form and open it again."
    if (rooms.length === 0) return "Loading the rooms…"
    return options.length === 0 ? `No room called “${term.trim()}”.` : null
  }

  return (
    <>
      <input type="hidden" name="resourceId" value={value} />
      <SearchPicker
        label="Room"
        placeholder="Name or kind of room"
        chosen={chosen}
        onChoose={({ id }) => {
          setTerm("")
          onChange(id)
        }}
        onClear={() => onChange("")}
        term={term}
        onTermChange={setTerm}
        options={options}
        message={message()}
        locked={locked}
      />
    </>
  )
}
