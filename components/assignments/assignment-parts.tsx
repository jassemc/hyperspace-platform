import { lastDay, longDate } from "@/components/record/account"
import type { AssignmentDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { ASSIGNMENT_STATE_LABELS, type AssignmentState } from "./assignment-state"

export function AssignmentStateBadge({ state }: Readonly<{ state: AssignmentState }>) {
  return (
    <span className={cn("shrink-0 rounded-md px-2 py-0.5 font-bold", state === "over" ? "bg-slate-200" : "bg-tint")}>
      {ASSIGNMENT_STATE_LABELS[state]}
    </span>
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
