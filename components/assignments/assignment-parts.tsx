import { StatusTag, type StatusTone } from "@/components/status-tag"
import { lastDay, longDate } from "@/components/record/account"
import type { AssignmentDto } from "@/lib/service/HsService"
import { ASSIGNMENT_STATE_LABELS, type AssignmentState } from "./assignment-state"

const STATE_TONES: Record<AssignmentState, StatusTone> = { now: "good", later: "coming", over: "off" }

export function AssignmentStateBadge({ state }: Readonly<{ state: AssignmentState }>) {
  return (
    <StatusTag tone={STATE_TONES[state]}>{ASSIGNMENT_STATE_LABELS[state]}</StatusTag>
  )
}

export function AssignmentDates({ assignment, today }: Readonly<{ assignment: Pick<AssignmentDto, "startsAt" | "endsAt">; today: string }>) {
  return (
    <p className="text-muted-foreground">
      From {longDate(assignment.startsAt, today)}
      {assignment.endsAt ? ` to ${longDate(lastDay(assignment.endsAt), today)}` : ", no end date"}
    </p>
  )
}
