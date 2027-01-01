"use client"

import Link from "next/link"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { customerOf } from "@/app/space/resources/card-facts"
import type { ResourceAssignmentDto, ResourceDto } from "@/lib/service/HsService"
import { AssignmentActionButtons } from "./assignment-actions-buttons"
import { assignmentState } from "./assignment-state"
import { AssignmentDates, AssignmentStateBadge } from "./assignment-parts"

/** Everyone a room was given to, with what can be done about those who still have it. */
export function RoomHolders({
  room,
  holders,
  today,
}: Readonly<{ room: ResourceDto; holders: ResourceAssignmentDto[]; today: string }>) {
  return (
    <ul>
      {holders.map((assignment) => {
        const { membership } = assignment
        const customer = customerOf(membership)
        return (
        <li key={assignment.id} className="flex items-start justify-between gap-2 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={membershipPath(membership.id)}
                prefetch={false}
                className="min-w-0 font-bold text-primary wrap-anywhere hover:underline"
              >
                {customer}
              </Link>
              <AssignmentStateBadge state={assignmentState(assignment, today)} />
            </div>
            {membership.name !== customer && <p className="text-muted-foreground">{membership.name}</p>}
            <AssignmentDates assignment={assignment} today={today} />
            {assignment.notes && <p className="text-muted-foreground">{assignment.notes}</p>}
          </div>
          <AssignmentActionButtons assignment={assignment} membershipId={membership.id} resourceName={room.name} today={today} />
        </li>
        )
      })}
    </ul>
  )
}
