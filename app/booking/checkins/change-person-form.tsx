"use client"

import { useState } from "react"
import { CustomerPicker, type Customer } from "@/components/form/customer-picker"
import { Choices } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { CheckinDto } from "@/lib/service/HsService"
import { changeVisitPersonAction, type ChangePersonState } from "./actions"
import { FreeVisits, useVisitHistory } from "./visit-hints"
import { basisOf, CHANGE_PERSON_PROBLEMS } from "./visit-problems"

/** The visit was somebody else's. Mount it only while open. */
export function ChangePersonForm({ visit, memberName, onClose }: Readonly<{ visit: CheckinDto; memberName: string; onClose: () => void }>) {
  const [member, setMember] = useState<Customer | null>(null)
  const [basis, setBasis] = useState(() => basisOf(visit.entitlementUsed))
  // Whom the tick for another trial day was for.
  const [againFor, setAgainFor] = useState("")
  const history = useVisitHistory(member?.id)
  const { save, pending, error, state } = useFormSave<ChangePersonState>({
    action: changeVisitPersonAction,
    done: member ? `The visit is ${member.title}’s now` : "The visit is changed",
    problems: CHANGE_PERSON_PROBLEMS,
    fallback: "The visit could not be changed.",
    onClose,
  })
  const again = againFor !== "" && againFor === member?.id
  const secondTrial = basis === "trial" && Boolean(history?.trialDays) && !again && !state.checkedIn
  const missing = () => {
    if (!member) return "Choose a person first."
    if (member.id === visit.memberId) return `This visit is already ${memberName}’s. Choose somebody else.`
    return secondTrial ? "Tick that they get another trial day, or choose something else." : null
  }

  return (
    <FormDialog
      small
      title="Change the person"
      description={`The visit moves from ${memberName} with the same times. ${memberName} gets back the credits it used.`}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Change the person" pending={pending} missing={missing()} error={error} />}
    >
      <input type="hidden" name="id" value={visit.id} />
      <input type="hidden" name="locationId" value={visit.locationId} />
      <input type="hidden" name="checkedInAt" value={visit.checkedInAt} />
      <input type="hidden" name="checkedOutAt" value={visit.checkedOutAt ?? ""} />
      <CustomerPicker only="member" value={member} onChange={setMember} locked={state.checkedIn ? "They are checked in already." : undefined} />
      <Choices
        label="Covered by"
        name="force"
        value={basis}
        onChange={setBasis}
        options={[
          { value: "plan", label: "Their plan", detail: "Or a half-day credit" },
          { value: "visitor", label: "Visitor", detail: "Takes nothing from a plan" },
          { value: "trial", label: "Trial day", detail: "Takes nothing from a plan" },
        ]}
        className="sm:grid-cols-3"
      />
      {member && !state.checkedIn && (
        <FreeVisits history={history} trial={basis === "trial"} again={again} onAgain={(next) => setAgainFor(next ? member.id : "")} />
      )}
    </FormDialog>
  )
}
