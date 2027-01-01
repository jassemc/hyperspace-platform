"use client"

import { useState } from "react"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { Choices, MoreFields, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock, SummaryPrice } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { HtField } from "@/components/form/price-fields"
import { useVatDefault } from "@/components/form/billing-defaults"
import type { ActionState } from "@/lib/action-state"
import { formatHt, formatHtAsTtc } from "@/lib/format"
import { apiString } from "@/lib/api-value"
import type { ChargeDto } from "@/lib/service/HsService"
import { createChargeAction, updateChargeAction } from "./actions"
import { CHARGE_PROBLEMS } from "./charge-problems"
import type { CreatableChargeKind } from "./charge-meta"

interface AddChargeFormProps {
  /** The one to change. A new one without it. */
  charge?: ChargeDto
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

const customerOf = ({ member, company }: ChargeDto) =>
  openingCustomer({ memberId: member?.id, companyId: company?.id, name: company?.name ?? member?.fullName })

function ChargeForm({ charge, onClose, defaultMemberId, defaultCompanyId, defaultCustomerName }: Readonly<AddChargeFormProps>) {
  const [customer, setCustomer] = useState(() =>
    charge ? customerOf(charge) : openingCustomer({ memberId: defaultMemberId, companyId: defaultCompanyId, name: defaultCustomerName })
  )
  const [kind, setKind] = useState<CreatableChargeKind>(charge?.kind === "store" ? "store" : "one_off")
  const [amount, setAmount] = useState(charge ? String(charge.amountHt) : "")
  const vatDefault = useVatDefault()
  const [vatRate, setVatRate] = useState(String(charge?.vatRate ?? vatDefault))
  const { save, pending, error } = useFormSave<ActionState>({
    action: charge ? updateChargeAction : createChargeAction,
    done: charge ? "Charge saved" : "Charge added",
    problems: charge ? CHARGE_PROBLEMS : undefined,
    fallback: "The charge could not be saved.",
    onClose,
  })
  const accountingCode = apiString(charge?.accountingCode) ?? ""
  // Money given back stays money given back: only its size is a typing mistake.
  const givesBack = Boolean(charge && charge.amountHt < 0)
  const total = Number(amount) ? formatHtAsTtc(Number(amount), Number(vatRate) || 0) : null

  return (
    <FormDialog
      small
      title={charge ? "Edit charge" : "New charge"}
      description={
        charge
          ? apiString(charge.invoiceId) ? "It is on a draft invoice, which gets the new total." : undefined
          : "It waits until you put it on an invoice. Plans and bookings add their own charges."
      }
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          {total && <SummaryPrice lines={[]} totalLabel="Total" total={total} ht={formatHt(Number(amount))} />}
          <SaveBlock label={charge ? "Save changes" : "Add charge"} pending={pending} missing={chooseFirst([!customer && "a customer"])} error={error} />
        </>
      }
    >
      {charge && <input type="hidden" name="id" value={charge.id} />}
      <CustomerPicker
        value={customer}
        onChange={setCustomer}
        locked={charge && "For someone else, delete this charge and add a new one."}
      />
      <TextField name="description" label="What is it for" placeholder="Printing, 40 pages" hint="The customer reads this on the invoice." defaultValue={charge?.description} required />
      <div className="grid gap-5 sm:grid-cols-2">
        <HtField
          name="amountHt"
          label="Amount, in TND HT"
          vatRate={Number(vatRate) || 0}
          // The number pad of an iPhone has no minus.
          inputMode={givesBack ? "text" : "decimal"}
          min={givesBack ? undefined : "0.001"}
          max={givesBack ? "-0.001" : undefined}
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
      <MoreFields label="For the accountant" defaultOpen={accountingCode !== ""}>
        <TextField name="accountingCode" label="Accounting code" placeholder="706100" defaultValue={accountingCode} />
      </MoreFields>
    </FormDialog>
  )
}
