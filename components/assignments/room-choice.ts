import { customerOf } from "@/app/space/resources/card-facts"
import { addDays } from "@/components/booking/calendar/types"
import type { PickerOption } from "@/components/form/search-picker"
import { lastDay, longDate } from "@/components/record/account"
import type { MembershipDto, PlanDto, ResourceAssignmentDto, ResourceDto, ResourceHeldDto } from "@/lib/service/HsService"
import { holderDuring } from "./assignment-state"

/** `startsAt` is empty while the day is not chosen; `endsAt` is the first day without the room. */
export interface GivenDays {
  startsAt: string
  endsAt: string | null
}

/** `day`, or the first day of a membership that starts later. */
export const firstDayFor = ({ startsAt }: Pick<MembershipDto, "startsAt">, day: string): string => (startsAt.slice(0, 10) > day ? startsAt.slice(0, 10) : day)

/** The API ends it with the membership at the latest, so a later holder is not in the way. */
export function endWithin(membershipEnd: string | null | undefined, endsAt: string): string | null {
  if (!membershipEnd) return endsAt || null
  const free = addDays(membershipEnd.slice(0, 10), 1)
  return endsAt && endsAt < free ? endsAt : free
}

type Held = { startsAt: string; endsAt?: string | null }

/** " from 1 February until 9 March", or ", no end date". */
function heldWords({ startsAt, endsAt }: Held, today: string): string {
  const from = startsAt.slice(0, 10) > today ? ` from ${longDate(startsAt, today)}` : ""
  return `${from}${endsAt ? ` until ${longDate(lastDay(endsAt), today)}` : ", no end date"}`
}

/**
 * The days a room goes with a new membership. Without a last day a plan bought once ends with its last credit,
 * where one day means the first day itself. Mirrors the API's rule.
 */
export function givenWith(
  plan: (Pick<PlanDto, "kind"> & { benefits: { benefitKind: string; expiresAfterDays?: number | null }[] }) | null | undefined,
  startsAt: string,
  lastChosen: string,
): GivenDays {
  if (lastChosen || !startsAt || plan?.kind !== "one_off") return { startsAt, endsAt: endWithin(lastChosen, "") }
  const credits = plan.benefits.filter(({ benefitKind }) => benefitKind === "credit")
  const days = Math.max(0, ...credits.map(({ expiresAfterDays }) => expiresAfterDays || Infinity))
  if (days === 0 || days === Infinity) return { startsAt, endsAt: null }
  return { startsAt, endsAt: endWithin(days === 1 ? startsAt : addDays(startsAt, days), "") }
}

export function takenNote({ membership, ...days }: ResourceAssignmentDto, membershipId: string | null, today: string): string {
  const who = membership.id === membershipId ? "They have it already" : `Taken by ${customerOf(membership)}`
  return `${who}${heldWords(days, today)}`
}

/** Why the room cannot be given on those days, in words, or null. Only what the API refuses: the room itself, not the one around it. */
export function takenIn(
  { id, assignments = [], holds = [] }: Pick<ResourceDto, "id" | "assignments" | "holds">,
  days: GivenDays,
  membershipId: string | null,
  today: string,
): string | null {
  return noteOf(assignments.filter(({ resourceId }) => resourceId === id), holds.filter(({ resourceId }) => resourceId === id), days, membershipId, today)
}

function noteOf(assignments: ResourceAssignmentDto[], holds: ResourceHeldDto[], { startsAt, endsAt }: GivenDays, membershipId: string | null, today: string) {
  const holder = holderDuring(assignments, startsAt, endsAt)
  if (holder) return takenNote(holder, membershipId, today)
  const hold = holderDuring(holds, startsAt, endsAt)
  return hold && `Marked as taken (${hold.reason})${heldWords(hold, today)}`
}

/** A room in the list, marked when it is taken on those days. */
export function roomChoice(room: ResourceDto, days: GivenDays, membershipId: string | null, today: string): PickerOption {
  const option = { id: room.id, title: room.name, detail: room.resourceType?.name ?? "" }
  if (!room.active) return { ...option, note: "Archived", disabled: true }
  const own = takenIn(room, days, membershipId, today)
  if (own) return { ...option, note: own, disabled: Boolean(days.startsAt) }
  const { assignments = [], holds = [] } = room
  const around = noteOf(assignments.filter(({ resourceId }) => resourceId !== room.id), holds.filter(({ resourceId }) => resourceId !== room.id), days, membershipId, today)
  return around ? { ...option, note: `The room around it: ${around.charAt(0).toLowerCase()}${around.slice(1)}` } : option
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
