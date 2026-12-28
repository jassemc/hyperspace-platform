import type { ResourceDto } from "@/lib/service/HsService"

/** A room as the form offers it. */
export interface RoomChoice extends Pick<ResourceDto, "id" | "name" | "locationId" | "resourceTypeId" | "capacity" | "active" | "targetPlanIds"> {
  parentId: string | null
  typeName: string
}

interface Place {
  rooms: RoomChoice[]
  /** The room being edited; a new one has none yet. */
  roomId?: string
  locationId: string
  /** What the form has now. */
  parentId: string | null
  childIds: string[]
}

/** Desk 2 goes before desk 10. */
export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "en", { numeric: true })

/** A room and every one around it, nearest first. */
function lineOf(rooms: RoomChoice[], id: string | null): string[] {
  const line: string[] = []
  let next = id
  while (next && !line.includes(next)) {
    line.push(next)
    next = rooms.find((room) => room.id === next)?.parentId ?? null
  }
  return line
}

/** The rooms it can be part of. One for a single person holds no other, and nothing goes inside itself. */
export function parentChoices({ rooms, roomId, locationId, parentId, childIds }: Place): RoomChoice[] {
  const inside = roomId ? [roomId, ...childIds] : childIds
  return rooms
    .filter(
      (one) =>
        one.id === parentId ||
        (one.active &&
          one.capacity > 1 &&
          one.locationId === locationId &&
          !lineOf(rooms, one.id).some((id) => inside.includes(id))),
    )
    .toSorted(byName)
}

/** The rooms that can still go inside it: never one that is in another room, so no link is lost. */
export function childChoices({ rooms, roomId, locationId, parentId, childIds }: Place): RoomChoice[] {
  const around = lineOf(rooms, parentId)
  return rooms
    .filter(
      ({ id, active, locationId: at, parentId: within }) =>
        active && (within === null || within === roomId) && at === locationId && id !== roomId && !childIds.includes(id) && !around.includes(id),
    )
    .toSorted(byName)
}

/** What a save changes inside a room. Only this is sent, so what someone else put in meanwhile stays. */
export function childChanges(had: string[], has: string[]) {
  return { added: has.filter((id) => !had.includes(id)), removed: had.filter((id) => !has.includes(id)) }
}
