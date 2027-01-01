import { addDays } from "@/components/booking/calendar/types"
import type { AssignmentDto, ResourceAssignmentDto } from "@/lib/service/HsService"

type Dates = Pick<AssignmentDto, "startsAt" | "endsAt">

export type AssignmentState = "now" | "later" | "over"

export const ASSIGNMENT_STATE_LABELS: Record<AssignmentState, string> = {
  now: "Now",
  later: "Starts later",
  over: "Over",
}

/** Read as calendar days. The end is the first day without the room. */
export function assignmentState(
  { startsAt, endsAt }: Dates,
  today: string,
): AssignmentState {
  if (endsAt && endsAt.slice(0, 10) <= today) return "over"
  return startsAt.slice(0, 10) > today ? "later" : "now"
}

/** The first who has the room on one of those days. Every end is the first day without it; null is no end. */
export function holderDuring(assignments: ResourceAssignmentDto[], startsAt: string, endsAt: string | null): ResourceAssignmentDto | null {
  const reaches = (one: Dates) => (!endsAt || one.startsAt.slice(0, 10) < endsAt) && (!one.endsAt || one.endsAt.slice(0, 10) > startsAt)
  return assignments.find(reaches) ?? null
}

/** The first and the last day that can be chosen. */
export interface Days {
  min: string
  max?: string
}

export interface AssignmentChanges {
  /** The first day in the other room. */
  move: Days | null
  /** The first day without the room. Not offered on the first day of having it: that would keep it until tomorrow. */
  giveBack: Days | null
  /** Undone as if never given, which the API allows until the first day is over. */
  remove: boolean
}

/** What can still be done, by the API's rules. Null when nothing can. A planned end only ever comes sooner. */
export function assignmentChanges(assignment: Dates, today: string): AssignmentChanges | null {
  const state = assignmentState(assignment, today)
  if (state === "over") return null
  const start = assignment.startsAt.slice(0, 10)
  const max = assignment.endsAt ? addDays(assignment.endsAt.slice(0, 10), -1) : undefined
  const from = (min: string): Days | null => (max === undefined ? { min } : min <= max ? { min, max } : null)

  const remove = start >= today
  const move = from(state === "later" ? start : addDays(start, 1))
  const giveBack = start === today ? null : from(addDays(start, 1))
  return move || giveBack || remove ? { move, giveBack, remove } : null
}
