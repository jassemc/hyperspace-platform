"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { todayIn } from "@/components/booking/calendar/types"
import { cardLink } from "@/components/cards/parts"
import { TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { DateTimeField } from "@/components/pickers/date-time-field"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { ActionState } from "@/lib/action-state"
import type { ResourceDto, RoomBlockDto } from "@/lib/service/HsService"
import { toWallClock } from "@/lib/slots"
import { cn } from "@/lib/utils"
import { removeRoomBlockAction, roomBlocksAction, saveRoomBlockAction } from "./block-actions"

const PROBLEMS = {
  booking_conflict: "There is a booking in this time. Move or cancel it first, or choose another time.",
  room_already_blocked: "The room is already blocked for part of this time. Change that block instead.",
  room_block_not_found: "This block was removed in the meantime. Close this and look at the list again.",
}

type Room = Pick<ResourceDto, "id" | "name">

/** When the room is out of use, now or later, and the way to change it. */
export function RoomBlocks({ room, timeZone }: Readonly<{ room: Room; timeZone: string }>) {
  const [blocks, setBlocks] = useState<RoomBlockDto[] | "failed" | null>(null)
  const [editing, setEditing] = useState<RoomBlockDto | "new" | null>(null)
  const [removing, setRemoving] = useState<RoomBlockDto | null>(null)
  const [pending, setPending] = useState(false)

  // The room is a new object after every refresh, which follows each change made here.
  useEffect(() => {
    let stale = false
    roomBlocksAction(room.id).then(
      (loaded) => !stale && setBlocks(loaded ?? "failed"),
      () => !stale && setBlocks("failed"),
    )
    return () => {
      stale = true
    }
  }, [room])

  const when = (block: RoomBlockDto) => {
    const { day, time } = bookingWhen(block, timeZone)
    return `${day}, ${time}`
  }
  const remove = async (block: RoomBlockDto) => {
    setPending(true)
    const result = await removeRoomBlockAction(block.id).catch((): ActionState => ({ error: "No answer came back. Reload to see if it is removed." }))
    setPending(false)
    if (result.success || result.problemType === "room_block_not_found") {
      toast.success("The room can be booked again")
      setRemoving(null)
    } else toast.error(result.error)
  }

  return (
    <div className="space-y-3">
      {blocks === null ? (
        <Skeleton className="h-6 max-w-64" />
      ) : blocks === "failed" ? (
        <p className="text-destructive">Could not load when it is blocked. Reload to try again.</p>
      ) : blocks.length === 0 ? (
        <p>Not blocked</p>
      ) : (
        <ul className="space-y-3">
          {blocks.map((block) => (
            <li key={block.id} className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
              <div className="min-w-0">
                <p className="font-bold tabular-nums">{when(block)}</p>
                <p className="wrap-anywhere">{block.reason}</p>
              </div>
              <div className="flex gap-4">
                <button type="button" onClick={() => setEditing(block)} className={cn(cardLink, "min-h-9 cursor-pointer")}>
                  Change<span className="sr-only"> the block of {when(block)}</span>
                </button>
                <button type="button" onClick={() => setRemoving(block)} className={cn(cardLink, "min-h-9 cursor-pointer")}>
                  Remove<span className="sr-only"> the block of {when(block)}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="outline" size="touch" onClick={() => setEditing("new")}>
        Block the room
      </Button>

      {editing && (
        <BlockForm room={room} block={editing === "new" ? null : editing} timeZone={timeZone} onClose={() => setEditing(null)} />
      )}
      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && !pending && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this block?</AlertDialogTitle>
            <AlertDialogDescription>
              {room.name} can be booked again{removing && ` for ${when(removing)}`}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={() => removing && remove(removing)}>
              {pending ? "Removing…" : "Remove block"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function BlockForm({
  room,
  block,
  timeZone,
  onClose,
}: Readonly<{ room: Room; block: RoomBlockDto | null; timeZone: string; onClose: () => void }>) {
  const [startsAt, setStartsAt] = useState(block ? toWallClock(block.startsAt, timeZone) : "")
  const [endsAt, setEndsAt] = useState(block ? toWallClock(block.endsAt, timeZone) : "")
  const today = todayIn(timeZone)
  const { save, pending, error } = useFormSave<ActionState>({
    action: saveRoomBlockAction,
    done: block ? "Block saved" : `${room.name} is blocked`,
    problems: PROBLEMS,
    fallback: "The block could not be saved.",
    onClose,
  })
  const missing = !startsAt ? "Choose when it starts." : !endsAt ? "Choose when it ends." : endsAt <= startsAt ? "The end must be after the start." : null

  return (
    <FormDialog
      small
      title={block ? "Change the block" : `Block ${room.name}`}
      description="Nobody can book the room in this time. The website shows it as taken, without the reason."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={block ? "Save changes" : "Block the room"} pending={pending} missing={missing} error={error} />}
    >
      {block && <input type="hidden" name="id" value={block.id} />}
      <input type="hidden" name="resourceId" value={room.id} />
      <input type="hidden" name="timeZone" value={timeZone} />
      <div className="grid gap-2">
        <span aria-hidden className="font-semibold">From</span>
        <DateTimeField label="From" name="startsAt" value={startsAt} onChange={setStartsAt} today={today} />
      </div>
      <div className="grid gap-2">
        <span aria-hidden className="font-semibold">Until</span>
        <DateTimeField label="Until" name="endsAt" value={endsAt} onChange={setEndsAt} after={startsAt || undefined} today={today} />
      </div>
      <TextField name="reason" label="Reason" hint="Only your team sees it." placeholder="New carpet" defaultValue={block?.reason} maxLength={200} required />
    </FormDialog>
  )
}
