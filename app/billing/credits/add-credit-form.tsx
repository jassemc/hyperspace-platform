"use client"

import { useCallback, useState } from "react"
import { MEMBERSHIP_STATUS_LABELS } from "@/app/community/memberships/membership-status"
import { CustomerPicker, openingCustomer, type Customer } from "@/components/form/customer-picker"
import { Choices, DayField, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { readList } from "@/components/form/read-list"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { sentence } from "@/components/record/account"
import type { ActionState } from "@/lib/action-state"
import { businessToday } from "@/lib/format"
import type { CreditTypeDto, MembershipDto } from "@/lib/service/HsService"
import { grantCreditAction } from "./actions"
import { useResourceTypes } from "./use-resource-types"

interface AddCreditFormProps {
  /** Opened from a member's or a company's page: it starts on them. */
  defaultMemberId?: string
  defaultCompanyId?: string
  defaultCustomerName?: string
  isOpen: boolean
  onClose: () => void
}

/** Mount it only while open: it starts from its props once. */
export function AddCreditForm(props: Readonly<AddCreditFormProps>) {
  return props.isOpen ? <CreditForm {...props} /> : null
}

/** What bookings and check-ins spend. */
const SPENT_BY_THE_APP = [{ creditType: "room_hour" }, { creditType: "half_day" }]

const loadTypes = () => readList("creditTypes")

/** The customer's memberships that can still use credit; `null` when they could not be read. */
function useMemberships(customer: Customer | null) {
  const id = customer?.id
  const kind = customer?.kind
  const load = useCallback(() => readList("membershipsOf", kind === "member" ? { memberId: id } : { companyId: id }), [id, kind])
  const { items, failed } = useList<MembershipDto>(id ? load : null)
  if (!items && !failed) return null
  return { memberships: items && items.filter(({ status }) => status !== "ended") }
}

function CreditForm({ onClose, defaultMemberId, defaultCompanyId, defaultCustomerName }: Readonly<AddCreditFormProps>) {
  const [customer, setCustomer] = useState(() =>
    openingCustomer({ memberId: defaultMemberId, companyId: defaultCompanyId, name: defaultCustomerName })
  )
  const [chosenId, setChosenId] = useState("")
  // The two kinds the app itself spends are on offer while the rest loads, and without it.
  const kinds = useList<CreditTypeDto>(loadTypes).items ?? SPENT_BY_THE_APP
  const [expiresAt, setExpiresAt] = useState("")
  const { types, failed: typesFailed } = useResourceTypes()
  const answer = useMemberships(customer)
  const memberships = answer?.memberships ?? []
  // One candidate needs no choosing.
  const membershipId = memberships.length === 1 ? memberships[0].id : (memberships.find(({ id }) => id === chosenId)?.id ?? "")
  const { save, pending, error } = useFormSave<ActionState>({
    action: grantCreditAction,
    done: "Credit added",
    problems: { membership_not_found: "This membership no longer exists." },
    fallback: "The credit could not be added.",
    onClose,
  })

  const message = () => {
    if (!customer) return null
    if (!answer) return "Loading their memberships…"
    if (!answer.memberships) return "Their memberships could not be loaded. Choose the customer again to retry."
    if (memberships.length === 0) return "They have no running membership, and credit belongs to one. Sell them a membership first."
    return null
  }

  return (
    <FormDialog
      small
      title="Add credit"
      description="Bookings and check-ins use it up by themselves."
      onClose={onClose}
      onSubmit={save}
      aside={
        <SaveBlock
          label="Add credit"
          pending={pending}
          missing={chooseFirst([!customer && "a customer", !membershipId && "a membership"])}
          error={error}
        />
      }
    >
      <CustomerPicker value={customer} onChange={setCustomer} />
      {memberships.length > 0 && (
        <Choices
          label="Membership"
          name="membershipId"
          value={membershipId}
          onChange={setChosenId}
          options={memberships.map(({ id, name, status }) => ({ value: id, label: name, detail: MEMBERSHIP_STATUS_LABELS[status] }))}
          className="sm:grid-cols-2"
        />
      )}
      {message() && <p role="status" className="text-sm text-muted-foreground">{message()}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField name="creditType" label="Kind of credit">
          {kinds.map(({ creditType }) => (
            <option key={creditType} value={creditType}>{sentence(creditType)}</option>
          ))}
        </SelectField>
        <TextField name="amount" label="How many" type="number" inputMode="numeric" min="1" step="1" defaultValue={1} required />
        <SelectField
          name="resourceTypeId"
          label="Good for"
          hint={typesFailed ? "The kinds of room could not be loaded, so it can only be good for all." : null}
        >
          <option value="">Every kind of room</option>
          {types?.map(({ id, name }) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </SelectField>
        <DayField
          label="Use it by"
          name="expiresAt"
          value={expiresAt}
          onChange={setExpiresAt}
          min={businessToday()}
          placeholder="No end date"
          clearable
        />
      </div>
      <TextField name="reason" label="Why" placeholder="The projector was broken" />
    </FormDialog>
  )
}
