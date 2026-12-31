"use client"

import { useState } from "react"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { DayField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import type { MembershipDto } from "@/lib/service/HsService"
import { updateMembershipAction } from "./actions"
import { runs } from "./membership-dates"
import { MEMBERSHIP_PROBLEMS } from "./membership-problems"
import { planChangeBlocker } from "./plan-change"
import { usePlanDiscounts } from "./use-plan-discounts"

/** The API lets only the name, discount, last day and notes change. */
export function EditMembershipForm({ membership, onClose }: Readonly<{ membership: MembershipDto; onClose: () => void }>) {
  const [discountId, setDiscountId] = useState(membership.discountId ?? "")
  const [endsAt, setEndsAt] = useState(membership.endsAt ?? "")
  const { forPlan, ownOption, loading, failed } = usePlanDiscounts(membership)
  const { save, pending, error } = useFormSave<ActionState>({
    action: updateMembershipAction,
    done: "Membership saved",
    problems: MEMBERSHIP_PROBLEMS,
    fallback: "The membership could not be saved.",
    onClose,
  })
  const customer = [membership.member?.fullName, membership.company?.name].filter(Boolean).join(", ")
  const cancelled = Boolean(membership.cancelledAt)

  const fitting = forPlan(membership.planId)
  const discountCode = fitting.find(({ id }) => id === discountId)?.code ?? (ownOption?.id === discountId ? ownOption.label : undefined)

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <TextField name="name" label="Name" defaultValue={membership.name} required data-autofocus />
          <div className="grid gap-5 sm:grid-cols-2">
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
            <SelectField
              name="discountId"
              label="Discount"
              value={discountId}
              onChange={(event) => setDiscountId(event.target.value)}
              hint={failed ? "The discounts could not be loaded. The one it has now is kept." : "Counts from the next charge on."}
            >
              <option value="">No discount</option>
              {ownOption && <option value={ownOption.id}>{ownOption.label}</option>}
              {fitting.map((discount) => (
                <option key={discount.id} value={discount.id}>{`${discount.code}, ${formatDiscountValue(discount)}`}</option>
              ))}
            </SelectField>
          </div>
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
              { label: "Discount", value: discountId && (discountCode ?? "The one it has now"), empty: "None" },
            ]}
          />
          <SaveBlock
            label="Save changes"
            pending={pending}
            // Until the discounts are here, its own may have no option to stand for it.
            missing={loading ? "Loading its discount…" : cancelled && !endsAt ? "A cancelled membership must keep a last day." : null}
            error={error}
          />
        </>
      }
    >
      <input type="hidden" name="id" value={membership.id} />
    </FormDialog>
  )
}
