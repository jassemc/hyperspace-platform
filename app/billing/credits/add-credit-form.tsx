"use client"

import { useEffect, useState } from "react"
import { MEMBERSHIP_STATUS_LABELS } from "@/app/community/memberships/membership-status"
import { CustomerPicker, openingCustomer, type Customer } from "@/components/form/customer-picker"
import { Choices, DayField, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { sentence } from "@/components/record/account"
import type { ActionState } from "@/lib/action-state"
import { businessToday } from "@/lib/format"
import { getListMemberships, getListPlans } from "@/lib/service"
import type { MembershipDto, PlanDto } from "@/lib/service/HsService"
import { grantCreditAction } from "./actions"
import { creditTypes } from "./credit-types"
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

/** The customer's memberships that can still use credit; `null` when they could not be read. */
function useMemberships(customer: Customer | null) {
  const [answer, setAnswer] = useState<{ of: string; memberships: MembershipDto[] | null } | null>(null)
  const id = customer?.id
  const kind = customer?.kind
  useEffect(() => {
    if (!id) return
    let cancelled = false
    getListMemberships({
      limit: 100,
      offset: 0,
      sort: "DESC",
      memberId: kind === "member" ? id : undefined,
      companyId: kind === "company" ? id : undefined,
    })
      .then((page) => {
        const all = (page.results ?? []) as MembershipDto[]
        if (!cancelled) setAnswer({ of: id, memberships: all.filter(({ status }) => status !== "ended") })
      })
      .catch((error) => {
        console.error("Failed to load the memberships", error)
        if (!cancelled) setAnswer({ of: id, memberships: null })
      })
    return () => {
      cancelled = true
    }
  }, [id, kind])
  return answer && answer.of === id ? answer : null
}

function CreditForm({ onClose, defaultMemberId, defaultCompanyId, defaultCustomerName }: Readonly<AddCreditFormProps>) {
  const [customer, setCustomer] = useState(() =>
    openingCustomer({ memberId: defaultMemberId, companyId: defaultCompanyId, name: defaultCustomerName })
  )
  const [chosenId, setChosenId] = useState("")
  const [kinds, setKinds] = useState(() => creditTypes([]))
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

  useEffect(() => {
    let cancelled = false
    getListPlans({ limit: 100, offset: 0, sort: "ASC" })
      .then((page) => !cancelled && setKinds(creditTypes((page.results ?? []) as PlanDto[])))
      // The two kinds the app itself spends stay on offer.
      .catch((failure) => console.error("Failed to load the credit kinds of the plans", failure))
    return () => {
      cancelled = true
    }
  }, [])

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
          {kinds.map((kind) => (
            <option key={kind} value={kind}>{sentence(kind)}</option>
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
