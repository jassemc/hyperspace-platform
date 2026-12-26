"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { Section as DialogSection } from "@/components/details-dialog-parts"
import { lastDay, longDate } from "@/components/record/account"
import { RecordSection } from "@/components/record/record-section"
import { Plus } from "lucide-react"
import { getListAssignments, getListMemberships, getListResources } from "@/lib/service"
import type { AssignmentDto, MembershipDto, ResourceDto } from "@/lib/service/HsService"
import { businessToday } from "@/lib/format"
import { cn } from "@/lib/utils"
import { AssignmentActionButtons } from "./assignment-actions-buttons"
import { AssignmentFormDialog, type AssignmentAnchor } from "./assignment-form-dialog"

/** Open-ended, or ended once the exclusive end date has passed. */
export function isAssignmentActive(assignment: AssignmentDto): boolean {
  if (!assignment.endsAt) return true
  return new Date(assignment.endsAt).getTime() > Date.now()
}

interface AssignmentsSectionProps {
  anchor: AssignmentAnchor
  /** What holds this is on screen; the list fetches only then. */
  open: boolean
  /** Hides the "Assign" button with this reason, e.g. a membership that is not active. */
  assignBlocker?: string | null
  /** Lets a parent (the details footer) open the create dialog. */
  createOpen?: boolean
  onCreateOpenChange?: (open: boolean) => void
}

/**
 * The assignments of one membership or one resource, with relocate / end on
 * each active row and a create button. Fetched per open like the pauses
 * list — a table must not fire a request per row for dialogs nobody opened.
 */
export function AssignmentsSection({
  anchor,
  open,
  assignBlocker = null,
  createOpen,
  onCreateOpenChange,
}: Readonly<AssignmentsSectionProps>) {
  const [assignments, setAssignments] = useState<AssignmentDto[] | null>(null)
  const [resources, setResources] = useState<ResourceDto[]>([])
  const [membershipNames, setMembershipNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [localCreateOpen, setLocalCreateOpen] = useState(false)
  const [version, setVersion] = useState(0)

  const isControlled = createOpen !== undefined
  const formOpen = isControlled ? createOpen : localCreateOpen
  const setFormOpen = isControlled ? (onCreateOpenChange ?? (() => undefined)) : setLocalCreateOpen
  const refetch = useCallback(() => setVersion((v) => v + 1), [])

  const anchorId = anchor.kind === "membership" ? anchor.membership.id : anchor.resource.id

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setFailed(false)

    const filter = anchor.kind === "membership" ? { membershipId: anchorId } : { resourceId: anchorId }
    // Resources are needed either way: for the resource name on each row and
    // as relocate destinations. Membership names only matter on a resource.
    Promise.all([
      getListAssignments({ limit: 100, offset: 0, sort: "DESC", ...filter }),
      getListResources({ limit: 100, offset: 0, sort: "ASC" }),
      anchor.kind === "resource" ? getListMemberships({ limit: 100, offset: 0, sort: "ASC" }) : Promise.resolve(null),
    ])
      .then(([assignmentPage, resourcePage, membershipPage]) => {
        if (cancelled) return
        setAssignments((assignmentPage.results ?? []) as AssignmentDto[])
        setResources((resourcePage.results ?? []) as ResourceDto[])
        if (membershipPage) {
          const names: Record<string, string> = {}
          for (const membership of (membershipPage.results ?? []) as MembershipDto[]) {
            names[membership.id] = membership.name
          }
          setMembershipNames(names)
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, anchor.kind, anchorId, version])

  // A membership has a page, a resource a dialog; each has its own headings.
  const onPage = anchor.kind === "membership"
  const Section = onPage ? RecordSection : DialogSection
  const today = businessToday()
  const resourceNames: Record<string, string> = {}
  for (const resource of resources) resourceNames[resource.id] = resource.name

  const counterpart = (assignment: AssignmentDto) =>
    anchor.kind === "membership"
      ? resourceNames[assignment.resourceId] ?? "Unknown room"
      : membershipNames[assignment.membershipId] ?? "Unknown membership"

  return (
    <>
      <Section
        title={anchor.kind === "membership" ? "Rooms and desks" : "Who has it"}
        aside={
          <Button
            variant="outline"
            size={onPage ? "touch" : "sm"}
            className={onPage ? undefined : "h-7"}
            disabled={Boolean(assignBlocker)}
            title={assignBlocker ?? undefined}
            onClick={() => setFormOpen(true)}
          >
            {!onPage && <Plus className="mr-1 h-3.5 w-3.5" />}
            {anchor.kind === "membership" ? "Give a room or desk" : "Give to a membership"}
          </Button>
        }
      >
        {failed ? (
          <p className={onPage ? "py-2 text-destructive" : "text-xs text-destructive"}>
            This could not be loaded. Reload to try again.
          </p>
        ) : loading || assignments === null ? (
          <Skeleton className="h-10 w-full" />
        ) : assignments.length === 0 ? (
          <p className={onPage ? "py-2 text-muted-foreground" : "text-xs text-muted-foreground"}>
            {anchor.kind === "membership"
              ? "No room or desk of their own."
              : "Nobody has it."}
          </p>
        ) : (
          <div className={onPage ? undefined : "rounded-lg border text-sm"}>
            {assignments.map((assignment) => {
              const active = isAssignmentActive(assignment)
              return (
                <div
                  key={assignment.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 border-b",
                    onPage ? "py-3" : "px-3 py-2 last:border-b-0",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {anchor.kind === "resource" ? (
                        <Link href={membershipPath(assignment.membershipId)} prefetch={false} className="text-primary hover:underline">
                          {counterpart(assignment)}
                        </Link>
                      ) : (
                        <span className="font-bold">{counterpart(assignment)}</span>
                      )}
                      <Badge
                        variant="secondary"
                        className={
                          active
                            ? "border-0 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : "border-0 bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                        }
                      >
                        {active ? "Active" : "Ended"}
                      </Badge>
                    </div>
                    <p className={cn("text-muted-foreground", !onPage && "text-xs")}>
                      {`From ${longDate(assignment.startsAt, today)}${
                        assignment.endsAt ? ` to ${longDate(lastDay(assignment.endsAt), today)}` : ", no end date"
                      }`}
                    </p>
                    {assignment.notes && <p className={cn("text-muted-foreground", !onPage && "text-xs")}>{assignment.notes}</p>}
                  </div>
                  {active && (
                    <div className="flex items-center gap-2">
                      <AssignmentActionButtons
                        assignmentId={assignment.id}
                        resourceName={resourceNames[assignment.resourceId] ?? "this room"}
                        resources={resources.filter((resource) => resource.id !== assignment.resourceId)}
                        onChanged={refetch}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Section>

      {formOpen && (
        <AssignmentFormDialog anchor={anchor} open={formOpen} onOpenChange={setFormOpen} onCreated={refetch} />
      )}
    </>
  )
}
