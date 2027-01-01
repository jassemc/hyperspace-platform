"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Archive, ArchiveRestore, Armchair, Ban, CalendarPlus, Edit, Loader2, MoreHorizontal, UserLock } from "lucide-react"
import type { ResourceDto } from "@/lib/service/HsService"
import { AssignmentFormDialog } from "@/components/assignments/assignment-form-dialog"
import { ArchiveResourceAlert } from "./archive-resource-alert"
import { setResourceActiveAction } from "./actions"
import { HoldForm } from "./hold-form"
import { canBeGiven } from "./holds"
import { BlockForm } from "./room-blocks"

interface ResourceRowActionsProps {
  resource: ResourceDto
  /** Only admins may change or archive a room. */
  canManage: boolean
  onBook?: () => void
  onEdit: (resource: ResourceDto) => void
  busy?: boolean
}

/** Archive stands in for delete: the API has no DELETE for resources, so `active` is flipped instead. */
function useResourceArchive(resource: ResourceDto) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const apply = async (nextActive: boolean): Promise<boolean> => {
    setPending(true)
    try {
      const formData = new FormData()
      formData.set("id", resource.id)
      formData.set("active", String(nextActive))
      const result = await setResourceActiveAction({}, formData)
      if (result.success) {
        toast.success(nextActive ? `${resource.name} restored` : `${resource.name} archived`)
        router.refresh()
        return true
      }
      toast.error(result.error ?? "The room could not be changed. Try again.")
      return false
    } finally {
      setPending(false)
    }
  }

  return { pending, archive: () => apply(false), restore: () => apply(true) }
}

/**
 * What can be done with a room, behind one "⋯". The
 * dialogs are controlled from here rather than nested in menu items, since
 * the menu unmounts its content on close.
 */
export function ResourceRowActions({ resource, canManage, onBook, onEdit, busy = false }: Readonly<ResourceRowActionsProps>) {
  const { pending, archive, restore } = useResourceArchive(resource)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [holdOpen, setHoldOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)
  // Only what is booked by time can be blocked, on the clock of its location.
  const timeZone = resource.active && resource.resourceType?.canBook ? resource.today?.timezone : undefined

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11" disabled={pending || busy}>
            {pending || busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
            <span className="sr-only">Open actions for {resource.name}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {onBook && (
            <DropdownMenuItem onSelect={onBook}>
              <CalendarPlus />
              New booking
            </DropdownMenuItem>
          )}
          {canManage && (
            <DropdownMenuItem onSelect={() => onEdit(resource)}>
              <Edit />
              Edit
            </DropdownMenuItem>
          )}
          {/* Rooms booked by the hour are never one customer's own. */}
          {canBeGiven(resource) && (
            <>
              <DropdownMenuItem onSelect={() => setAssignOpen(true)}>
                <Armchair />
                Give to a membership
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setHoldOpen(true)}>
                <UserLock />
                Mark as taken
              </DropdownMenuItem>
            </>
          )}
          {timeZone && (
            <DropdownMenuItem onSelect={() => setBlockOpen(true)}>
              <Ban />
              Block the room
            </DropdownMenuItem>
          )}
          {canManage && <DropdownMenuSeparator />}
          {canManage &&
            (resource.active ? (
              <DropdownMenuItem variant="destructive" onSelect={() => setArchiveOpen(true)}>
                <Archive />
                Archive
              </DropdownMenuItem>
            ) : (
              // Restoring is harmless, so it goes straight through without a dialog.
              <DropdownMenuItem onSelect={() => void restore()}>
                <ArchiveRestore />
                Restore
              </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ArchiveResourceAlert
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        resourceName={resource.name}
        pending={pending}
        onConfirm={async () => {
          if (await archive()) setArchiveOpen(false)
        }}
      />

      {blockOpen && timeZone && <BlockForm room={resource} timeZone={timeZone} onClose={() => setBlockOpen(false)} />}

      {holdOpen && <HoldForm room={resource} onClose={() => setHoldOpen(false)} />}

      {assignOpen && (
        <AssignmentFormDialog anchor={{ kind: "resource", resource }} open={assignOpen} onOpenChange={setAssignOpen} />
      )}
    </>
  )
}
