"use client"

import { SetupList } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import type { ResourceTypeDto } from "@/lib/service/HsService"
import { AddResourceTypeForm } from "./add-resource-type-form"
import { RoomTypeCard, type TypeRooms } from "./room-type-card"
import { TYPE_USES, typeUseOf, usedAs } from "./type-use"

export function RoomTypeList({
  types,
  rooms,
  canManage,
}: Readonly<{
  types: ResourceTypeDto[] | null
  /** By type id, without the types that have none; null when they could not be loaded. */
  rooms: Record<string, TypeRooms> | null
  canManage: boolean
}>) {
  const { add, edit, editing, form } = useEditing<ResourceTypeDto>()
  return (
    <>
      <SetupList
        title="Room types"
        canManage={canManage}
        addLabel="New room type"
        onAdd={add}
        rows={types && types.toSorted((a, b) => a.name.localeCompare(b.name))}
        emptyText="There are no room types yet."
        searchLabel="Find a room type"
        searchText={(type) => [type.name, type.slug, usedAs(type)].join(" ")}
        tabs={[
          { label: "All", test: () => true },
          ...TYPE_USES.filter(({ value }) => types?.some((type) => typeUseOf(type) === value)).map(({ value, flags }) => ({ label: usedAs(flags), test: (type: ResourceTypeDto) => typeUseOf(type) === value })),
        ]}
        card={(type) => (
          <RoomTypeCard
            type={type}
            rooms={rooms && (rooms[type.id] ?? { total: 0, note: null })}
            onEdit={canManage ? () => edit(type) : undefined}
          />
        )}
      />
      <AddResourceTypeForm key={editing?.id ?? "new"} {...form} editingResourceType={editing} />
    </>
  )
}
