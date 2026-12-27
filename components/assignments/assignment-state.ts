import type { AssignmentDto } from "@/lib/service/HsService"

export type AssignmentState = "now" | "later" | "over"

export const ASSIGNMENT_STATE_LABELS: Record<AssignmentState, string> = {
  now: "Now",
  later: "Starts later",
  over: "Over",
}

/** Read as calendar days. The end is the first day without the room. */
export function assignmentState(
  { startsAt, endsAt }: Pick<AssignmentDto, "startsAt" | "endsAt">,
  today: string,
): AssignmentState {
  if (endsAt && endsAt.slice(0, 10) <= today) return "over"
  return startsAt.slice(0, 10) > today ? "later" : "now"
}

/** Moving and giving back set the end, and the API refuses to change one that is set. */
export const canChangeAssignment = ({ endsAt }: Pick<AssignmentDto, "endsAt">): boolean => !endsAt
