"use client"

import Link from "next/link"
import { rowActions, SetupList, SetupName } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import { roomTypeUrl } from "@/lib/navigation-config"
import type { ResourceTypeDto } from "@/lib/service/HsService"
import { AddResourceTypeForm } from "./add-resource-type-form"
import { TYPE_USES, typeUseOf } from "./type-use"

const NOT_USED = "Not booked or given out"

/** "Booked by the hour", or what of it applies when the settings are an unusual mix. */
function usedAs(type: ResourceTypeDto): string {
  const use = TYPE_USES.find(({ value }) => value === typeUseOf(type))
  if (use) return use.value === "open" ? NOT_USED : use.label
  return [type.canBook && "Can be booked", type.canAssign && "Can be given to a membership"].filter(Boolean).join(", ") || NOT_USED
}

export function RoomTypeList({
  types,
  roomCounts,
  canManage,
}: Readonly<{
  types: ResourceTypeDto[] | null
  /** Rooms by type id; null when unknown, as staff are not shown hidden rooms. */
  roomCounts: Record<string, number> | null
  canManage: boolean
}>) {
  const { add, edit, editing, form } = useEditing<ResourceTypeDto>()
  const rooms = (id: string) => {
    if (!roomCounts) return "See its rooms"
    const count = roomCounts[id] ?? 0
    return `${count} ${count === 1 ? "room" : "rooms"}`
  }
  return (
    <>
      <SetupList
        title="Room types"
        about="Every room and desk is of one type. The type decides how it is used and which prices it can have."
        canManage={canManage}
        addLabel="New room type"
        onAdd={add}
        rows={types}
        emptyText="There are no room types yet."
        searchLabel="Find a room type"
        searchText={(type) => [type.name, usedAs(type)].join(" ")}
        columns={[
          {
            head: "Name",
            cell: (type) => <SetupName onEdit={canManage ? () => edit(type) : undefined}>{type.name}</SetupName>,
          },
          { head: "How it is used", cell: usedAs },
          {
            head: "Rooms and desks",
            cell: ({ id, name }) => (
              <Link
                href={roomTypeUrl(id)}
                prefetch={false}
                aria-label={`${rooms(id)}: ${name}`}
                className="tabular-nums underline underline-offset-3 hover:text-primary"
              >
                {rooms(id)}
              </Link>
            ),
          },
          ...rowActions<ResourceTypeDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddResourceTypeForm key={editing?.id ?? "new"} {...form} editingResourceType={editing} />
    </>
  )
}
