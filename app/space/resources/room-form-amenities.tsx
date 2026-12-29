"use client"

import { TagList } from "@/components/form/tag-list"
import type { AmenityDto } from "@/lib/service/HsService"

/** What a room has. */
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
  return (
    <TagList
      title="Amenities"
      hint="What it comes with. The website shows them with the room."
      findLabel="Find an amenity"
      empty="There are no amenities yet. Add them under Settings, Catalog."
      tags={[...(listed ?? []), ...saved.filter(({ id }) => !listed?.some((amenity) => amenity.id === id))]}
      loading={listed === null}
      failed={failed}
      keeps={saved.length > 0}
      picked={picked}
      onChange={onChange}
    />
  )
}
