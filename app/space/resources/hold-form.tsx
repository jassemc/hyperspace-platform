"use client"

import { useState } from "react"
import { toast } from "sonner"
import { cardLink } from "@/components/cards/parts"
import { DayField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { lastDay, longDate } from "@/components/record/account"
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
import type { ActionState } from "@/lib/action-state"
import { businessToday } from "@/lib/format"
import type { ResourceDto, ResourceHeldDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { freeHoldAction, saveHoldAction } from "./hold-actions"
import { heldDays } from "./holds"

const PROBLEMS = {
  resource_assigned: "A membership has this room in that time. Choose other days, or take the room back first.",
  resource_already_held: "It is already marked as taken for part of that time. Change that instead.",
  resource_hold_not_found: "It was freed in the meantime. Close this and look at the room again.",
  resource_not_assignable: "This kind of room is booked by time. Block it instead.",
}

type Room = Pick<ResourceDto, "id" | "name">

/** When the room is marked as taken, and the way to change or end it. A new one starts in the menu of the room. */
export function RoomHolds({ room, holds, today }: Readonly<{ room: Room; holds: ResourceHeldDto[]; today: string }>) {
  const [editing, setEditing] = useState<ResourceHeldDto | null>(null)
  const [freeing, setFreeing] = useState<ResourceHeldDto | null>(null)
  const [pending, setPending] = useState(false)

  const free = async (hold: ResourceHeldDto) => {
    setPending(true)
    const result = await freeHoldAction(hold).catch((): ActionState => ({ error: "No answer came back. Reload to see if it is free." }))
    setPending(false)
    if (result.success || result.problemType === "resource_hold_not_found") {
      toast.success(`${room.name} is free again`)
      setFreeing(null)
    } else {
      toast.error(result.error)
      // Its days are old: the list shows the new ones.
      if (result.problemType === "date_range_invalid") setFreeing(null)
    }
  }

  return (
    <>
      <ul className="space-y-3">
        {holds.map((hold) => {
          const days = heldDays(hold, today)
          return (
            <li key={hold.id} className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
              <div className="min-w-0">
                <p className="font-bold wrap-anywhere">{hold.reason}</p>
                <p>{days}</p>
              </div>
              <div className="flex gap-4">
                <button type="button" onClick={() => setEditing(hold)} className={cn(cardLink, "min-h-9 cursor-pointer")}>
                  Change<span className="sr-only"> {hold.reason}, {days}</span>
                </button>
                <button type="button" onClick={() => setFreeing(hold)} className={cn(cardLink, "min-h-9 cursor-pointer")}>
                  Free it now<span className="sr-only">: {hold.reason}, {days}</span>
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {editing && <HoldForm room={room} hold={editing} onClose={() => setEditing(null)} />}
      <AlertDialog open={freeing !== null} onOpenChange={(open) => !open && !pending && setFreeing(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Free {room.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {freeing && freeing.startsAt > today
                ? `It would be taken from ${longDate(freeing.startsAt, today)}. Others can have it for those days again.`
                : "Others can have it from today."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={() => freeing && free(freeing)}>
              {pending ? "Freeing…" : "Free it now"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/** Takes a room out of the count without a membership, or changes such a mark. */
export function HoldForm({ room, hold, onClose }: Readonly<{ room: Room; hold?: ResourceHeldDto; onClose: () => void }>) {
  const [startsAt, setStartsAt] = useState(() => hold?.startsAt ?? businessToday())
  const [last, setLast] = useState(hold?.endsAt ? lastDay(hold.endsAt) : "")
  const { save, pending, error } = useFormSave<ActionState>({
    action: saveHoldAction,
    done: hold ? "Changes saved" : `${room.name} is marked as taken`,
    problems: PROBLEMS,
    fallback: "This could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title={hold ? `Change when ${room.name} is taken` : `Mark ${room.name} as taken`}
      description="The website counts it as taken, without the reason."
      onClose={onClose}
      onSubmit={save}
      aside={
        <SaveBlock label={hold ? "Save changes" : "Mark as taken"} pending={pending} missing={chooseFirst([!startsAt && "a first day"])} error={error} />
      }
    >
      {hold && <input type="hidden" name="id" value={hold.id} />}
      <input type="hidden" name="resourceId" value={room.id} />
      <div className="grid gap-5 sm:grid-cols-2">
        <DayField
          label="First day"
          name="startsAt"
          value={startsAt}
          onChange={(day) => {
            setStartsAt(day)
            if (last && last < day) setLast("")
          }}
        />
        <DayField
          label="Last day"
          hint="Leave it empty if you do not know yet."
          name="lastDay"
          value={last}
          onChange={setLast}
          min={startsAt}
          placeholder="No end"
          clearable
        />
      </div>
      <TextField name="reason" label="Reason" hint="Only your team sees it." placeholder="JCI partner" defaultValue={hold?.reason} maxLength={200} required />
    </FormDialog>
  )
}
