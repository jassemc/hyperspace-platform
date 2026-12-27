"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { DayField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { Button } from "@/components/ui/button"
import { useList } from "@/components/form/use-list"
import type { ActionState } from "@/lib/action-state"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"
import { endAssignmentAction, relocateAssignmentAction } from "./actions"
import { ASSIGNMENT_PROBLEMS } from "./assignment-problems"

interface AssignmentActionButtonsProps {
  assignmentId: string
  resourceName: string
  /** The room they have now. */
  resourceId: string
  /** Fired after a successful end or move so an inline list can refetch. */
  onChanged?: () => void
}

type FormProps = Readonly<AssignmentActionButtonsProps & { onClose: () => void }>

export function AssignmentActionButtons(props: Readonly<AssignmentActionButtonsProps>) {
  const [open, setOpen] = useState<"move" | "end" | null>(null)
  const close = () => setOpen(null)

  return (
    <>
      <Button variant="outline" size="touch" onClick={() => setOpen("move")}>
        Move
      </Button>
      <Button variant="outline" size="touch" onClick={() => setOpen("end")}>
        Give back
      </Button>
      {open === "move" && <MoveForm {...props} onClose={close} />}
      {open === "end" && <EndForm {...props} onClose={close} />}
    </>
  )
}

const loadRooms = () => getListResources({ limit: 100, offset: 0, sort: "ASC" })

function MoveForm({ assignmentId, resourceId, resourceName, onChanged, onClose }: FormProps) {
  const router = useRouter()
  const rooms = useList<ResourceDto>(loadRooms)
  const [room, setRoom] = useState<PickerOption | null>(null)
  const [day, setDay] = useState("")
  const { save, pending, error } = useFormSave<ActionState>({
    action: relocateAssignmentAction,
    done: "Moved to the other room",
    problems: ASSIGNMENT_PROBLEMS,
    fallback: "The move could not be saved.",
    onClose: () => {
      onClose()
      onChanged?.()
      router.refresh()
    },
  })
  const options = rooms.items
    ?.filter(({ id, active, resourceType }) => id !== resourceId && active && resourceType?.canAssign)
    .map(({ id, name, resourceType }) => ({ id, title: name, detail: resourceType?.name ?? "" }))

  return (
    <FormDialog
      small
      title="Move to another room"
      description={`They keep ${resourceName} until then.`}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Move" pending={pending} missing={chooseFirst([!room && "a room", !day && "a first day"])} error={error} />}
    >
      <input type="hidden" name="id" value={assignmentId} />
      <ListPicker
        label="New room"
        placeholder="Name of a room or desk"
        name="resourceId"
        options={options ?? null}
        failed={rooms.failed}
        empty="There is no other room to give."
        value={room}
        onChange={setRoom}
      />
      <DayField label="First day in the new room" name="effectiveDate" value={day} onChange={setDay} className="sm:max-w-xs" />
    </FormDialog>
  )
}

function EndForm({ assignmentId, resourceName, onChanged, onClose }: FormProps) {
  const router = useRouter()
  const [day, setDay] = useState("")
  const { save, pending, error } = useFormSave<ActionState>({
    action: endAssignmentAction,
    done: `${resourceName} given back`,
    problems: ASSIGNMENT_PROBLEMS,
    fallback: "This could not be saved.",
    onClose: () => {
      onClose()
      onChanged?.()
      router.refresh()
    },
  })

  return (
    <FormDialog
      small
      title={`Give back ${resourceName}`}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Give back" pending={pending} missing={chooseFirst([!day && "a day"])} error={error} />}
    >
      <input type="hidden" name="id" value={assignmentId} />
      <DayField
        label="Free again on"
        hint="They have it up to and including the day before."
        name="endsAt"
        value={day}
        onChange={setDay}
        className="sm:max-w-xs"
      />
    </FormDialog>
  )
}
