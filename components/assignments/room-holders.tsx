"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import type { RoomHolder } from "@/app/space/resources/panel-data"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"
import { AssignmentActionButtons } from "./assignment-actions-buttons"
import { canChangeAssignment } from "./assignment-state"
import { AssignmentDates, AssignmentStateBadge } from "./assignment-parts"

/** Everyone a room was given to, with what can be done about those who still have it. */
export function RoomHolders({
  room,
  holders,
  today,
}: Readonly<{ room: ResourceDto; holders: RoomHolder[]; today: string }>) {
  const [others, setOthers] = useState<ResourceDto[]>([])
  const canMove = holders.some(({ assignment }) => canChangeAssignment(assignment))
  useEffect(() => {
    if (!canMove) return
    let stale = false
    getListResources({ limit: 100, offset: 0, sort: "ASC" }).then(
      (page) => !stale && setOthers(((page.results ?? []) as ResourceDto[]).filter(({ id }) => id !== room.id)),
      // The move form then says there is no other room.
      () => undefined,
    )
    return () => {
      stale = true
    }
  }, [canMove, room.id])

  return (
    <ul>
      {holders.map(({ assignment, state, customer, plan }) => (
        <li key={assignment.id} className="border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
          <div className="flex items-start justify-between gap-3">
            <Link
              href={membershipPath(assignment.membershipId)}
              prefetch={false}
              className="min-w-0 font-bold text-primary wrap-anywhere hover:underline"
            >
              {customer ?? "Open the membership"}
            </Link>
            <AssignmentStateBadge state={state} />
          </div>
          {plan && plan !== customer && <p className="text-muted-foreground">{plan}</p>}
          <AssignmentDates assignment={assignment} today={today} />
          {assignment.notes && <p className="text-muted-foreground">{assignment.notes}</p>}
          {canChangeAssignment(assignment) && (
            <div className="flex gap-2 pt-2">
              <AssignmentActionButtons assignmentId={assignment.id} resourceName={room.name} resources={others} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
