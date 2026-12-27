"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Nothing, RecordSection } from "@/components/record/record-section"
import { getListAssignments, getListResources } from "@/lib/service"
import type { AssignmentDto, MembershipDto, ResourceDto } from "@/lib/service/HsService"
import { businessToday } from "@/lib/format"
import { AssignmentActionButtons } from "./assignment-actions-buttons"
import { AssignmentFormDialog } from "./assignment-form-dialog"
import { AssignmentDates, AssignmentStateBadge } from "./assignment-parts"
import { assignmentState, canChangeAssignment } from "./assignment-state"

/** The rooms and desks one membership has, with moving and giving back on each. */
export function AssignmentsSection({
  membership,
  assignBlocker = null,
}: Readonly<{
  membership: MembershipDto
  /** Why no room can be given now, e.g. a membership that is not active. */
  assignBlocker?: string | null
}>) {
  const [loaded, setLoaded] = useState<{ assignments: AssignmentDto[]; rooms: ResourceDto[] } | "failed" | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [version, setVersion] = useState(0)
  const refetch = useCallback(() => setVersion((v) => v + 1), [])
  const membershipId = membership.id

  useEffect(() => {
    let stale = false
    // The rooms name each row and are where it can be moved to.
    Promise.all([
      getListAssignments({ limit: 100, offset: 0, sort: "DESC", membershipId }),
      getListResources({ limit: 100, offset: 0, sort: "ASC" }),
    ]).then(
      ([assignments, rooms]) =>
        !stale &&
        setLoaded({
          assignments: (assignments.results ?? []) as AssignmentDto[],
          rooms: (rooms.results ?? []) as ResourceDto[],
        }),
      () => !stale && setLoaded("failed"),
    )
    return () => {
      stale = true
    }
  }, [membershipId, version])

  const today = businessToday()

  return (
    <>
      <RecordSection
        title="Rooms and desks"
        aside={
          <Button
            variant="outline"
            size="touch"
            disabled={Boolean(assignBlocker)}
            title={assignBlocker ?? undefined}
            onClick={() => setFormOpen(true)}
          >
            Give a room or desk
          </Button>
        }
      >
        {loaded === null ? (
          <Skeleton className="h-10 w-full" />
        ) : loaded === "failed" ? (
          <p className="py-2 text-destructive">This could not be loaded. Reload to try again.</p>
        ) : loaded.assignments.length === 0 ? (
          <Nothing>No room or desk of their own.</Nothing>
        ) : (
          loaded.assignments.map((assignment) => {
            const state = assignmentState(assignment, today)
            const room = loaded.rooms.find(({ id }) => id === assignment.resourceId)
            return (
              <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{room?.name ?? "Unknown room"}</span>
                    <AssignmentStateBadge state={state} />
                  </div>
                  <AssignmentDates assignment={assignment} today={today} />
                  {assignment.notes && <p className="text-muted-foreground">{assignment.notes}</p>}
                </div>
                {canChangeAssignment(assignment) && (
                  <div className="flex items-center gap-2">
                    <AssignmentActionButtons
                      assignmentId={assignment.id}
                      resourceName={room?.name ?? "this room"}
                      resources={loaded.rooms.filter(({ id }) => id !== assignment.resourceId)}
                      onChanged={refetch}
                    />
                  </div>
                )}
              </div>
            )
          })
        )}
      </RecordSection>

      {formOpen && (
        <AssignmentFormDialog
          anchor={{ kind: "membership", membership }}
          open
          onOpenChange={setFormOpen}
          onCreated={refetch}
        />
      )}
    </>
  )
}
