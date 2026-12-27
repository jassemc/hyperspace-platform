"use client"

import { useState } from "react"
import { AmenityIcon } from "@/components/amenity-icon"
import { matches } from "@/components/setup/find"
import type { AmenityDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { FindField, FormSection, focusRing, listMessage, SHORT } from "./room-form-parts"

/** What a room has, as the tags of the booking page. One click puts a tag on or takes it off. */
export function RoomFormAmenities({
  listed,
  failed,
  saved,
  picked,
  onChange,
}: Readonly<{
  /** Null while they load. */
  listed: AmenityDto[] | null
  failed: boolean
  /** What the room had. It stays on offer when the list does not have it. */
  saved: AmenityDto[]
  picked: string[]
  onChange: (picked: string[]) => void
}>) {
  const [typed, setTyped] = useState("")
  const all = [...(listed ?? []), ...saved.filter(({ id }) => !listed?.some((amenity) => amenity.id === id))].toSorted((a, b) =>
    a.name.localeCompare(b.name),
  )
  const found = all.filter(({ name }) => matches(name, typed))
  const toggle = (id: string) => onChange(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id])

  return (
    <FormSection
      title="Amenities"
      hint="What it comes with. The website shows them with the room."
      failed={failed}
      message={listMessage({
        failed,
        loading: listed === null,
        empty: all.length === 0 && "There are no amenities yet. Add them under Space.",
        keeps: saved.length > 0,
      })}
    >
      {all.length > SHORT && (
        <FindField
          label="Find an amenity"
          value={typed}
          onChange={setTyped}
          onEnter={() => {
            if (!found[0]) return
            toggle(found[0].id)
            setTyped("")
          }}
        />
      )}
      {all.length > 0 && found.length === 0 && <p role="status" className="mt-3 text-sm text-muted-foreground">Nothing matches your search.</p>}
      <ul className="mt-4 flex flex-wrap gap-2">
        {found.map(({ id, name, icon }) => {
          const on = picked.includes(id)
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(id)}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-left transition-colors",
                  on ? "border-primary bg-primary font-semibold text-primary-foreground" : "hover:bg-accent",
                  focusRing,
                )}
              >
                <AmenityIcon icon={icon} className={cn("size-4.5 shrink-0", !on && "text-primary")} />
                {name}
              </button>
            </li>
          )
        })}
      </ul>
    </FormSection>
  )
}
