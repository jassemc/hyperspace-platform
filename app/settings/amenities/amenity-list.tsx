"use client"

import { Pencil } from "lucide-react"
import { NamedIcon } from "@/components/named-icon"
import { SetupList } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import type { AmenityDto } from "@/lib/service/HsService"
import { AddAmenityForm } from "./add-amenity-form"

const CARD = "flex h-full w-full items-stretch overflow-hidden rounded-xl border bg-background text-left text-base"

/** One amenity as the website draws it. For admins a click opens its form. */
function AmenityCard({ amenity, onEdit }: Readonly<{ amenity: AmenityDto; onEdit?: () => void }>) {
  const { name, slug, icon } = amenity
  const content = (
    <>
      <span className="grid w-16 shrink-0 place-items-center bg-secondary text-primary">
        <NamedIcon icon={icon} className="size-7" />
      </span>
      <span className="min-w-0 flex-1 px-3.5 py-3">
        <span className="block font-bold wrap-anywhere">{name}</span>
        <span className="block text-sm text-muted-foreground wrap-anywhere">{slug}</span>
      </span>
    </>
  )
  if (!onEdit) return <div className={CARD}>{content}</div>
  return (
    <button
      type="button"
      onClick={onEdit}
      className={`${CARD} group cursor-pointer hover:border-primary focus-visible:outline-2 focus-visible:outline-foreground`}
    >
      <span className="sr-only">Edit </span>
      {content}
      <Pencil aria-hidden="true" className="mr-4 size-4 shrink-0 self-center text-muted-foreground group-hover:text-primary" />
    </button>
  )
}

export function AmenityList({ amenities, canManage }: Readonly<{ amenities: AmenityDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<AmenityDto>()
  return (
    <>
      <SetupList
        title="Amenities"
        canManage={canManage}
        addLabel="New amenity"
        onAdd={add}
        rows={amenities && amenities.toSorted((a, b) => a.name.localeCompare(b.name))}
        emptyText="There are no amenities yet."
        searchLabel="Find an amenity"
        searchText={({ name, slug }) => [name, slug].join(" ")}
        card={(amenity) => <AmenityCard amenity={amenity} onEdit={canManage ? () => edit(amenity) : undefined} />}
        cardsClassName="grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]"
      />
      <AddAmenityForm key={editing?.id ?? "new"} {...form} editingAmenity={editing} />
    </>
  )
}
