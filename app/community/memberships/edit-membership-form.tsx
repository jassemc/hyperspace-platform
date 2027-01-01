"use client"

import { useState } from "react"
import { DayField, Field, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import type { MembershipDto } from "@/lib/service/HsService"
import { updateMembershipAction } from "./actions"
import { AutoRenewField, autoRenewFact } from "./auto-renew-field"
import { runs } from "./membership-dates"
import { MEMBERSHIP_PROBLEMS } from "./membership-problems"
import { membershipSnapshot } from "./membership-snapshot"
import { planChangeBlocker } from "./plan-change"

/** The API lets only the name, last day, automatic renewal and notes change. */
export function EditMembershipForm({ membership, onClose }: Readonly<{ membership: MembershipDto; onClose: () => void }>) {
  const [endsAt, setEndsAt] = useState(membership.endsAt ?? "")
  const [autoRenew, setAutoRenew] = useState(membership.autoRenew)
  const { save, pending, error } = useFormSave<ActionState>({
    action: updateMembershipAction,
    done: "Membership saved",
    problems: MEMBERSHIP_PROBLEMS,
    fallback: "The membership could not be saved.",
    onClose,
  })
  const customer = [membership.member?.fullName, membership.company?.name].filter(Boolean).join(", ")
  const cancelled = Boolean(membership.cancelledAt)
  const renews = !cancelled && membershipSnapshot(membership).plan?.kind !== "one_off"

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <TextField name="name" label="Name" defaultValue={membership.name} required data-autofocus />
          <DayField
            label="Last day"
            hint={cancelled ? "It is cancelled, so it must have one." : "It ends that evening, without a notice period. Empty means it goes on."}
            name="endsAt"
            value={endsAt}
            onChange={setEndsAt}
            min={membership.startsAt}
            placeholder="Goes on"
            clearable={!cancelled}
          />
          {renews && <AutoRenewField value={autoRenew} saved={membership.autoRenew} onChange={setAutoRenew} />}
        </>
      ),
    },
    {
      value: "notes",
      label: "Notes",
      content: (
        <Field id="notes" label="Notes" hint="Only staff see these.">
          <TextArea id="notes" name="notes" rows={6} defaultValue={membership.notes ?? ""} />
        </Field>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title="Edit membership"
      description={`The plan and its price stay as agreed.${planChangeBlocker(membership) ? "" : " To change them, use Change plan or Change price."}`}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Customer", value: customer },
              { label: "Plan", value: membership.plan.name },
              { label: "Runs", value: runs(membership.startsAt, endsAt) },
              ...(renews ? [autoRenewFact(autoRenew)] : []),
            ]}
          />
          <SaveBlock
            label="Save changes"
            pending={pending}
            missing={cancelled && !endsAt ? "A cancelled membership must keep a last day." : null}
            error={error}
          />
        </>
      }
    >
      <input type="hidden" name="id" value={membership.id} />
    </FormDialog>
  )
}
