"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { DayField, Field, MoreFields, TextArea } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import { Notice } from "@/components/form/notice"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { longDate } from "@/components/record/account"
import type { ActionState } from "@/lib/action-state"
import { allPages } from "@/lib/all-pages"
import { businessToday, nextDay } from "@/lib/format"
import { getListMemberships } from "@/lib/service"
import type { MembershipDto, ResourceDto } from "@/lib/service/HsService"
import { createAssignmentAction } from "./actions"
import { ASSIGNMENT_PROBLEMS } from "./assignment-problems"
import { loadRoomsToGive } from "./load-rooms"
import { endWithin, firstDayFor, planNote, roomChoice, stillFree, takenIn } from "./room-choice"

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

/** All that have not ended: a desk can be given before the first day. */
const loadMemberships = async () => ({
  results: (await allPages<MembershipDto>((page) => getListMemberships({ ...page, sort: "ASC" }))).filter(({ status }) => status !== "ended"),
})

export function AssignmentFormDialog(props: Readonly<AssignmentFormDialogProps>) {
  return props.open ? <AssignmentForm {...props} /> : null
}

function AssignmentForm({ anchor, onOpenChange, onCreated }: Readonly<AssignmentFormDialogProps>) {
  const router = useRouter()
  const forMembership = anchor.kind === "membership"
  const rooms = useList<ResourceDto>(forMembership ? loadRoomsToGive : null)
  const memberships = useList<MembershipDto>(forMembership ? null : loadMemberships)
  const [picked, setPicked] = useState<PickerOption | null>(null)
  const [startsAt, setStartsAt] = useState(() => (forMembership ? firstDayFor(anchor.membership, businessToday()) : businessToday()))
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
  const today = businessToday()
  const membership = forMembership ? anchor.membership : memberships.items?.find(({ id }) => id === picked?.id)
  const days = { startsAt, endsAt: endWithin(membership?.endsAt, endsAt) }
  const roomOptions = forMembership
    ? (rooms.items?.filter(({ active }) => active).map((one) => roomChoice(one, days, anchor.membership.id, today)) ?? null)
    : null
  const chosen = forMembership ? stillFree(roomOptions, picked) : picked
  const room = forMembership ? rooms.items?.find(({ id }) => id === chosen?.id) : anchor.resource
  const taken = !forMembership && startsAt ? takenIn(anchor.resource, days, membership?.id ?? null, today) : null
  const notIncluded = room && membership && planNote(room, membership)
  const membershipOptions =
    memberships.items?.map(({ id, name, member, company, startsAt: first }) => ({
      id,
      title: member?.fullName ?? company?.name ?? name,
      detail: first.slice(0, 10) > today ? `${name}, starts ${longDate(first, today)}` : name,
    })) ?? null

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
            onChange={setPicked}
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
            empty="There is no membership to give it to."
            value={chosen}
            onChange={(next) => {
              setPicked(next)
              const theirs = memberships.items?.find(({ id }) => id === next?.id)
              if (theirs && startsAt) setStartsAt(firstDayFor(theirs, startsAt))
            }}
          />
        </>
      )}
      {taken && <Notice>{taken}. Choose other days.</Notice>}
      {chosen?.note && <Notice>{chosen.note}</Notice>}
      {notIncluded && <Notice>{notIncluded}</Notice>}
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
