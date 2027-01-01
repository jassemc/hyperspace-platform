import { ownRoomOf } from "@/components/assignments/room-missing"
import { roomChoice, type GivenDays } from "@/components/assignments/room-choice"
import type { PickerOption } from "@/components/form/search-picker"
import type { PlanDto, ResourceDto } from "@/lib/service/HsService"

/**
 * The rooms and desks that go with the plan, and the one kept for them. `rooms` has every room that can be
 * given, or is null while it loads: until then the one kept for them is all there is.
 */
export function roomsToSell({
  rooms,
  ownRoom,
  planId,
  days,
  today,
}: {
  rooms: ResourceDto[] | null
  ownRoom: { id: string; name: string } | null
  planId: string | undefined
  days: GivenDays
  today: string
}): PickerOption[] {
  if (!rooms) return ownRoom ? [{ id: ownRoom.id, title: ownRoom.name, detail: "" }] : []
  return rooms
    .filter(({ id, active, targetPlanIds }) => id === ownRoom?.id || (active && targetPlanIds.includes(planId ?? "")))
    .map((room) => roomChoice(room, days, null, today))
}

/** What it means to choose none. */
export function noRoomHint(plan: Pick<PlanDto, "id" | "name"> & { benefits: { benefitType: string }[] }, rooms: ResourceDto[]): string {
  const own = ownRoomOf(plan, rooms)
  return own
    ? `${plan.name} comes with a ${own} of their own. Choose it now, or later from the membership.`
    : "Only if they keep the same desk. Without one they sit at any free desk."
}
