import type { PickerOption } from "@/components/form/search-picker"
import type { ResourceDto } from "@/lib/service/HsService"

const plain = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

/** The rooms matching what was typed, each with its kind and size. */
export function roomOptions(rooms: ResourceDto[], term: string): PickerOption[] {
  const wanted = plain(term.trim())
  return rooms
    .filter((room) => plain(`${room.name} ${room.resourceType?.name ?? ""}`).includes(wanted))
    .map((room) => ({
      id: room.id,
      title: room.name,
      detail: [
        room.resourceType?.name,
        room.capacity ? `${room.capacity} ${room.capacity === 1 ? "person" : "people"}` : null,
      ]
        .filter(Boolean)
        .join(", "),
    }))
}
