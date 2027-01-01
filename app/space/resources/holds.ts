import { assignmentState } from "@/components/assignments/assignment-state"
import { lastDay, longDate } from "@/components/record/account"
import type { ResourceDto, ResourceHeldDto } from "@/lib/service/HsService"

/** A room someone can have for themselves: given to a membership, or marked as taken without one. */
export const canBeGiven = ({ active, resourceType }: Pick<ResourceDto, "active" | "resourceType">): boolean =>
  active && Boolean(resourceType?.canAssign)

/** When the room itself is marked as taken, now or later. */
export const ownHolds = ({ id, holds = [] }: Pick<ResourceDto, "id" | "holds">, today: string): ResourceHeldDto[] =>
  holds
    .filter((hold) => hold.resourceId === id && assignmentState(hold, today) !== "over")
    .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt))

/** "1 January to 12 January". The API gives the first free day, people read the last one taken. */
export function heldDays({ startsAt, endsAt }: Pick<ResourceHeldDto, "startsAt" | "endsAt">, today: string): string {
  const first = longDate(startsAt, today)
  if (!endsAt) return `From ${first}, no end date`
  const last = longDate(lastDay(endsAt), today)
  return first === last ? first : `${first} to ${last}`
}
