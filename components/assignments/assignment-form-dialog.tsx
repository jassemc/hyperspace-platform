"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { DayField, Field, MoreFields, TextArea } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import type { ActionState } from "@/lib/action-state"
import { businessToday, nextDay } from "@/lib/format"
import { getListMemberships, getListResources } from "@/lib/service"
import type { MembershipDto, ResourceDto } from "@/lib/service/HsService"
import { createAssignmentAction } from "./actions"
import { ASSIGNMENT_PROBLEMS } from "./assignment-problems"

/** Where the form was opened from: that side is fixed, the other one is chosen. */
export type AssignmentAnchor =
  | { kind: "membership"; membership: MembershipDto }
  | { kind: "resource"; resource: ResourceDto }

interface AssignmentFormDialogProps {
  anchor: AssignmentAnchor
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Fired after a successful create so an inline list can refetch. */
  onCreated?: () => void
}

const loadRooms = () => getListResources({ limit: 100, offset: 0, sort: "ASC" })
const loadMemberships = () => getListMemberships({ limit: 100, offset: 0, sort: "ASC", status: "active" })

export function AssignmentFormDialog(props: Readonly<AssignmentFormDialogProps>) {
  return props.open ? <AssignmentForm {...props} /> : null
}

function AssignmentForm({ anchor, onOpenChange, onCreated }: Readonly<AssignmentFormDialogProps>) {
  const router = useRouter()
  const forMembership = anchor.kind === "membership"
  const rooms = useList<ResourceDto>(forMembership ? loadRooms : null)
  const memberships = useList<MembershipDto>(forMembership ? null : loadMemberships)
  const [chosen, setChosen] = useState<PickerOption | null>(null)
  const [startsAt, setStartsAt] = useState(() => businessToday())
  const [endsAt, setEndsAt] = useState("")
  const { save, pending, error, state } = useFormSave<ActionState>({
    action: createAssignmentAction,
    done: "Room given",
    problems: ASSIGNMENT_PROBLEMS,
    fallback: "The room could not be given.",
    onClose: () => {
      onCreated?.()
      router.refresh()
      onOpenChange(false)
    },
  })
  // Only rooms people keep; the rest is booked by time.
  const roomOptions =
    rooms.items
      ?.filter(({ active, resourceType }) => active && resourceType?.canAssign)
      .map(({ id, name, resourceType }) => ({ id, title: name, detail: resourceType?.name ?? "" })) ?? null
  const membershipOptions =
    memberships.items?.map(({ id, name, member, company }) => ({ id, title: member?.fullName ?? company?.name ?? name, detail: name })) ?? null

  return (
    <FormDialog
      small
      title={forMembership ? "Give a room or desk" : `Give ${anchor.resource.name} to someone`}
      description={forMembership ? `For the membership ${anchor.membership.name}.` : undefined}
      onClose={() => onOpenChange(false)}
      onSubmit={save}
      aside={
        <SaveBlock
          label="Give room"
          pending={pending || Boolean(state.success)}
          missing={chooseFirst([!chosen && (forMembership ? "a room" : "a membership"), !startsAt && "a first day"])}
          error={error}
        />
      }
    >
      {forMembership ? (
        <>
          <input type="hidden" name="membershipId" value={anchor.membership.id} />
          <ListPicker
            label="Room"
            placeholder="Name of a room or desk"
            name="resourceId"
            options={roomOptions}
            failed={rooms.failed}
            empty="There is no room to give. Room types that are given to a membership are set under Settings, Catalog."
            value={chosen}
            onChange={setChosen}
          />
        </>
      ) : (
        <>
          <input type="hidden" name="resourceId" value={anchor.resource.id} />
          <ListPicker
            label="Membership"
            placeholder="Name of a person, company or plan"
            name="membershipId"
            options={membershipOptions}
            failed={memberships.failed}
            empty="There is no active membership."
            value={chosen}
            onChange={setChosen}
          />
        </>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <DayField
          label="First day"
          name="startsAt"
          value={startsAt}
          onChange={(day) => {
            setStartsAt(day)
            if (endsAt && endsAt <= day) setEndsAt("")
          }}
        />
        <DayField
          label="Free again on"
          hint="Leave it empty to keep it as long as the membership runs."
          name="endsAt"
          value={endsAt}
          onChange={setEndsAt}
          min={startsAt && nextDay(startsAt)}
          placeholder="No end"
          clearable
        />
      </div>
      <MoreFields label="Notes">
        <Field id="notes" label="Notes" hint="Only staff see these.">
          <TextArea id="notes" name="notes" />
        </Field>
      </MoreFields>
    </FormDialog>
  )
}
