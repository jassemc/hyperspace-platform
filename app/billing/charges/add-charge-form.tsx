"use client"

import { useState } from "react"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { Choices, MoreFields, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock, SummaryPrice } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useVatDefault } from "@/components/form/billing-defaults"
import type { ActionState } from "@/lib/action-state"
import { formatTtc, priceTtc } from "@/lib/format"
import { createChargeAction } from "./actions"
import type { CreatableChargeKind } from "./charge-meta"

interface AddChargeFormProps {
  /** Opened from a member's or a company's page: it starts on them. */
  defaultMemberId?: string
  defaultCompanyId?: string
  defaultCustomerName?: string
  isOpen: boolean
  onClose: () => void
}

/** Mount it only while open: it starts from its props once. */
export function AddChargeForm(props: Readonly<AddChargeFormProps>) {
  return props.isOpen ? <ChargeForm {...props} /> : null
}

function ChargeForm({ onClose, defaultMemberId, defaultCompanyId, defaultCustomerName }: Readonly<AddChargeFormProps>) {
  const [customer, setCustomer] = useState(() =>
    openingCustomer({ memberId: defaultMemberId, companyId: defaultCompanyId, name: defaultCustomerName })
  )
  const [kind, setKind] = useState<CreatableChargeKind>("one_off")
  const [amount, setAmount] = useState("")
  const vatDefault = useVatDefault()
  const [vatRate, setVatRate] = useState(String(vatDefault))
  const { save, pending, error } = useFormSave<ActionState>({
    action: createChargeAction,
    done: "Charge added",
    fallback: "The charge could not be saved.",
    onClose,
  })
  const total = Number(amount) > 0 ? formatTtc(priceTtc(Number(amount), Number(vatRate) || 0)) : null

  return (
    <FormDialog
      small
      title="New charge"
      description="It waits until you put it on an invoice. Plans and bookings add their own charges."
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          {total && <SummaryPrice lines={[]} totalLabel="Total" total={total} />}
          <SaveBlock label="Add charge" pending={pending} missing={chooseFirst([!customer && "a customer"])} error={error} />
        </>
      }
    >
      <CustomerPicker value={customer} onChange={setCustomer} />
      <TextField name="description" label="What is it for" placeholder="Printing, 40 pages" hint="The customer reads this on the invoice." required />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="amountHt"
          label="Amount, in TND HT"
          type="number"
          inputMode="decimal"
          min="0.001"
          step="0.001"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <TextField
          name="vatRate"
          label="VAT, in %"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
          value={vatRate}
          onChange={(event) => setVatRate(event.target.value)}
        />
      </div>
      <Choices
        label="Kind"
        name="kind"
        value={kind}
        onChange={setKind}
        options={[
          { value: "one_off", label: "One-time service" },
          { value: "store", label: "Shop item" },
        ]}
        className="sm:grid-cols-2"
      />
      <MoreFields label="For the accountant">
        <TextField name="accountingCode" label="Accounting code" placeholder="706100" />
      </MoreFields>
    </FormDialog>
  )
}
