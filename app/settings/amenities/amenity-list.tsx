"use client"

import { rowActions, SetupList, SetupName } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import type { AmenityDto } from "@/lib/service/HsService"
import { AddAmenityForm } from "./add-amenity-form"

export function AmenityList({ amenities, canManage }: Readonly<{ amenities: AmenityDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<AmenityDto>()
  return (
    <>
      <SetupList
        title="Amenities"
        about="What a room has or a plan includes, like a projector or a locker. The website shows them with an icon."
        canManage={canManage}
        addLabel="New amenity"
        onAdd={add}
        rows={amenities}
        emptyText="There are no amenities yet."
        searchLabel="Find an amenity"
        searchText={({ name, icon }) => [name, icon].join(" ")}
        columns={[
          {
            head: "Name",
            cell: (amenity) => <SetupName onEdit={canManage ? () => edit(amenity) : undefined}>{amenity.name}</SetupName>,
          },
          {
            head: "Icon on the website",
            cell: ({ icon }) => icon || <span className="text-muted-foreground">None</span>,
          },
          ...rowActions<AmenityDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddAmenityForm key={editing?.id ?? "new"} {...form} editingAmenity={editing} />
    </>
  )
}
