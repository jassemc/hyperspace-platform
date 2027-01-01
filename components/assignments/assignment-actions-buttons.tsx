"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeftRight, Trash2, Undo2 } from "lucide-react"
import { Choices, DayField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import { Notice } from "@/components/form/notice"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { useList } from "@/components/form/use-list"
import type { ActionState } from "@/lib/action-state"
import { getMembership } from "@/lib/service"
import type { AssignmentDto, MembershipDto, ResourceDto } from "@/lib/service/HsService"
import { endAssignmentAction, relocateAssignmentAction } from "./actions"
import { ASSIGNMENT_PROBLEMS } from "./assignment-problems"
import { assignmentChanges, assignmentState, type Days } from "./assignment-state"
import { RemoveAssignmentAlert } from "./remove-assignment-alert"
import { loadRoomsToGive } from "./load-rooms"
import { planNote, roomChoice, stillFree } from "./room-choice"

interface AssignmentActionButtonsProps {
  assignment: Pick<AssignmentDto, "id" | "startsAt" | "endsAt" | "resourceId">
  /** Whose room it is. */
  membershipId: string
  resourceName: string
  today: string
  /** Fired after a successful change so an inline list can refetch. */
  onChanged?: () => void
}

type FormProps = Readonly<AssignmentActionButtonsProps & { days: Days; onClose: () => void }>

/** The "⋯" of one given room; nothing once it can no longer be changed. */
export function AssignmentActionButtons(props: Readonly<AssignmentActionButtonsProps>) {
  const [open, setOpen] = useState<"move" | "end" | "remove" | null>(null)
  const close = () => setOpen(null)
  const changes = assignmentChanges(props.assignment, props.today)
  if (!changes) return null
  const { move, giveBack, remove } = changes

  return (
    <>
      <RecordMenu label={props.resourceName}>
        {move && (
          <DropdownMenuItem onSelect={() => setOpen("move")}>
            <ArrowLeftRight />
            Move
          </DropdownMenuItem>
        )}
        {giveBack && (
          <DropdownMenuItem onSelect={() => setOpen("end")}>
            <Undo2 />
            Give back
          </DropdownMenuItem>
        )}
        {remove && (
          <DropdownMenuItem variant="destructive" onSelect={() => setOpen("remove")}>
            <Trash2 />
            Remove
          </DropdownMenuItem>
        )}
      </RecordMenu>
      {open === "move" && move && <MoveForm {...props} days={move} onClose={close} />}
      {open === "end" && giveBack && <EndForm {...props} days={giveBack} onClose={close} />}
      <RemoveAssignmentAlert {...props} open={open === "remove"} onClose={close} />
    </>
  )
}

function MoveForm({ assignment, membershipId, resourceName, today, days, onChanged, onClose }: FormProps) {
  const router = useRouter()
  const rooms = useList<ResourceDto>(loadRoomsToGive)
  // Only for its plan, so the form works without it.
  const loadMembership = useCallback(async () => ({ results: [await getMembership(membershipId)] }), [membershipId])
  const membership = useList<MembershipDto>(loadMembership).items?.[0]
  const [picked, setPicked] = useState<PickerOption | null>(null)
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
  const others = rooms.items?.filter(({ id, active }) => id !== assignment.resourceId && active) ?? null
  const given = { startsAt: day, endsAt: assignment.endsAt ?? null }
  const options = others?.map((one) => roomChoice(one, given, membershipId, today)) ?? null
  const room = stillFree(options, picked)
  const target = others?.find(({ id }) => id === room?.id)
  const notIncluded = target && membership && planNote(target, membership)

  return (
    <FormDialog
      small
      title="Move to another room"
      description={`They keep ${resourceName} until then.`}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Move" pending={pending} missing={chooseFirst([!room && "a room", !day && "a first day"])} error={error} />}
    >
      <input type="hidden" name="id" value={assignment.id} />
      <ListPicker
        label="New room"
        placeholder="Name of a room or desk"
        name="resourceId"
        options={options}
        failed={rooms.failed}
        empty="There is no other room to give."
        value={room}
        onChange={setPicked}
      />
      {room?.note && <Notice>{room.note}</Notice>}
      {notIncluded && <Notice>{notIncluded}</Notice>}
      <DayField label="First day in the new room" name="effectiveDate" value={day} onChange={setDay} {...days} className="sm:max-w-xs" />
    </FormDialog>
  )
}

const NOW = { value: "now", label: "Now", detail: "The room is free from today." } as const

function EndForm({ assignment, resourceName, today, days, onChanged, onClose }: FormProps) {
  const router = useRouter()
  const theirs = assignmentState(assignment, today) === "now"
  const [when, setWhen] = useState<"now" | "day">(theirs ? "now" : "day")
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
      aside={<SaveBlock label="Give back" pending={pending} missing={chooseFirst([when === "day" && !day && "a day"])} error={error} />}
    >
      <input type="hidden" name="id" value={assignment.id} />
      {theirs && (
        <Choices
          label="When"
          name="when"
          value={when}
          onChange={setWhen}
          options={days.min === days.max ? [NOW] : [NOW, { value: "day", label: "On another day" }]}
          className="sm:grid-cols-2"
        />
      )}
      {when === "now" ? (
        <input type="hidden" name="endsAt" value={today} />
      ) : (
        <DayField
          label="Free again on"
          hint="They have it up to and including the day before."
          name="endsAt"
          value={day}
          onChange={setDay}
          {...days}
          className="sm:max-w-xs"
        />
      )}
    </FormDialog>
  )
}
