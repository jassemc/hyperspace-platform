"use client"

import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Plus, X } from "lucide-react"
import { SelectField } from "@/components/form/fields"
import { matches } from "@/components/setup/find"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { FindField, FormSection, focusRing, listMessage, SHORT } from "./room-form-parts"
import { byName, childChoices, parentChoices, type RoomChoice } from "./room-form-place"

function RoomText({ room, note }: Readonly<{ room: RoomChoice; note?: string | null }>) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block font-bold wrap-anywhere">{room.name}</span>
      <span className="block text-sm text-muted-foreground">{[room.typeName, note].filter(Boolean).join(", ")}</span>
    </span>
  )
}

/** The room this one is part of, and those inside it, as its card names them. */
export function RoomFormRelatives({
  listed,
  failed,
  roomId,
  locationId,
  parentId,
  onParent,
  childIds,
  onChildren,
}: Readonly<{
  /** Every room; null while they load. */
  listed: RoomChoice[] | null
  failed: boolean
  roomId?: string
  locationId: string
  parentId: string | null
  onParent: (id: string | null) => void
  childIds: string[]
  onChildren: (ids: string[]) => void
}>) {
  const [typed, setTyped] = useState("")
  const [showAll, setShowAll] = useState(false)
  const section = useRef<HTMLDivElement>(null)
  const rooms = listed ?? []
  const place = { rooms, roomId, locationId, parentId, childIds }
  const nameOf = (id: string | null) => rooms.find((one) => one.id === id)?.name

  const inside = rooms.filter(({ id }) => childIds.includes(id)).toSorted(byName)
  const choices = childChoices(place)
  // Those it had are free again as soon as they are taken off.
  const elsewhere = (one: RoomChoice) => one.parentId !== null && one.parentId !== roomId
  const offered = showAll ? choices : choices.filter((one) => !elsewhere(one))
  const more = choices.length - offered.length
  const found = offered.filter(({ name, typeName }) => matches(`${name} ${typeName}`, typed))

  /** The button that was used moves to the other list, so the one that takes its place gets the focus. */
  const change = (next: string[], list: "inside" | "others", index: number) => {
    flushSync(() => onChildren(next))
    const buttons = section.current?.querySelectorAll<HTMLElement>(`[data-list=${list}]`) ?? []
    const target = buttons[Math.min(index, buttons.length - 1)] ?? section.current?.querySelector<HTMLElement>("[data-list]")
    target?.focus()
  }

  return (
    <div ref={section} className="space-y-7">
      <FormSection title="Part of" hint="The room around this one. A desk in a private office is part of that office, and is taken when the office is.">
        <div className="mt-3">
          <SelectField
            name="partOf"
            label="Room around it"
            value={parentId ?? ""}
            onChange={(event) => onParent(event.target.value || null)}
            disabled={!listed}
            hint={failed ? "The rooms could not be loaded, so this stays as it is. Close the form and open it again to change it." : null}
          >
            <option value="">{listed || failed ? "None, it stands on its own" : "Loading…"}</option>
            {parentChoices(place).map(({ id, name, typeName }) => (
              <option key={id} value={id}>
                {name} ({typeName})
              </option>
            ))}
          </SelectField>
        </div>
      </FormSection>

      <FormSection
        title="Inside it"
        hint="The desks or rooms in this one."
        failed={failed}
        message={listMessage({ failed, loading: listed === null, empty: inside.length === 0 && "None yet.", keeps: false })}
      >
        {inside.length > 0 && (
          <ul className="-mx-2 mt-2">
            {inside.map((one, at) => (
              <li key={one.id} className="flex min-h-14 items-center gap-3 border-b px-2 py-1.5">
                <RoomText room={one} note={elsewhere(one) ? `moves here from ${nameOf(one.parentId) ?? "another room"}` : null} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  data-list="inside"
                  aria-label={`Take out ${one.name}`}
                  onClick={() => change(childIds.filter((id) => id !== one.id), "inside", at)}
                  className="size-11 shrink-0"
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </FormSection>

      {choices.length > 0 && (
        <FormSection title="Put a room inside" hint="It can be in one room at a time.">
          {offered.length > SHORT && (
            <FindField
              label="Find a room"
              value={typed}
              onChange={setTyped}
              onEnter={() => {
                if (!found[0]) return
                setTyped("")
                onChildren([...childIds, found[0].id])
              }}
            />
          )}
          {offered.length > 0 && found.length === 0 && <p role="status" className="mt-3 text-sm text-muted-foreground">Nothing matches your search.</p>}
          <ul className="-mx-2 mt-2">
            {found.map((one, at) => (
              <li key={one.id}>
                <button
                  type="button"
                  data-list="others"
                  onClick={() => change([...childIds, one.id], "others", at)}
                  className={cn("flex min-h-14 w-full cursor-pointer items-center gap-3 border-b px-2 py-1.5 text-left transition-colors hover:bg-accent", focusRing)}
                >
                  <span className="sr-only">Put inside </span>
                  <RoomText room={one} note={elsewhere(one) ? `now in ${nameOf(one.parentId) ?? "another room"}` : null} />
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center text-primary">
                    <Plus className="size-5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {more > 0 && (
            <Button
              type="button"
              variant="outline"
              size="touch"
              className="mt-4"
              onClick={() => {
                flushSync(() => setShowAll(true))
                section.current?.querySelector<HTMLElement>("[data-list=others]")?.focus()
              }}
            >
              Show {more} that {more === 1 ? "is" : "are"} in another room
            </Button>
          )}
        </FormSection>
      )}
    </div>
  )
}
