import { customerOf } from "@/app/space/resources/card-facts"
import { addDays } from "@/components/booking/calendar/types"
import type { PickerOption } from "@/components/form/search-picker"
import { lastDay, longDate } from "@/components/record/account"
import type { MembershipDto, ResourceAssignmentDto, ResourceDto } from "@/lib/service/HsService"
import { holderDuring } from "./assignment-state"

/** `startsAt` is empty while the day is not chosen; `endsAt` is the first day without the room. */
export interface GivenDays {
  startsAt: string
  endsAt: string | null
}

/** The API ends it with the membership at the latest, so a later holder is not in the way. */
export function endWithin(membershipEnd: string | null | undefined, endsAt: string): string | null {
  if (!membershipEnd) return endsAt || null
  const free = addDays(membershipEnd.slice(0, 10), 1)
  return endsAt && endsAt < free ? endsAt : free
}

export function takenNote({ membership, startsAt, endsAt }: ResourceAssignmentDto, membershipId: string | null, today: string): string {
  const who = membership.id === membershipId ? "They have it already" : `Taken by ${customerOf(membership)}`
  const from = startsAt.slice(0, 10) > today ? ` from ${longDate(startsAt, today)}` : ""
  return `${who}${from}${endsAt ? ` until ${longDate(lastDay(endsAt), today)}` : ", no end date"}`
}

/** Who has the room itself on those days, which the API refuses to give twice. */
export const ownHolder = ({ id, assignments }: Pick<ResourceDto, "id" | "assignments">, { startsAt, endsAt }: GivenDays) =>
  holderDuring((assignments ?? []).filter(({ resourceId }) => resourceId === id), startsAt, endsAt)

/** A room in the list, marked when it is taken on those days. */
export function roomChoice(room: ResourceDto, days: GivenDays, membershipId: string | null, today: string): PickerOption {
  const option = { id: room.id, title: room.name, detail: room.resourceType?.name ?? "" }
  const own = ownHolder(room, days)
  if (own) return { ...option, note: takenNote(own, membershipId, today), disabled: Boolean(days.startsAt) }
  const around = holderDuring((room.assignments ?? []).filter(({ resourceId }) => resourceId !== room.id), days.startsAt, days.endsAt)
  if (!around) return option
  const note = takenNote(around, membershipId, today)
  return { ...option, note: `The room around it: ${note.charAt(0).toLowerCase()}${note.slice(1)}` }
}

/** What was picked, unless other days made it taken. */
export const stillFree = (options: PickerOption[] | null, picked: PickerOption | null): PickerOption | null =>
  options?.find(({ id, disabled }) => id === picked?.id && !disabled) ?? null

/** Staff may give any room; this only says that it is not part of what was sold. */
export function planNote(
  { targetPlanIds }: Pick<ResourceDto, "targetPlanIds">,
  { planId, plan }: Pick<MembershipDto, "planId"> & { plan: Pick<MembershipDto["plan"], "name"> },
): string | null {
  if (targetPlanIds.length === 0 || targetPlanIds.includes(planId)) return null
  return `The plan ${plan.name} does not include this room. You can still give it.`
}
