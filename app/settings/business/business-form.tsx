"use client"

import { useState } from "react"
import { TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { Button } from "@/components/ui/button"
import type { ActionState } from "@/lib/action-state"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { updateBusinessSettingsAction } from "./actions"
import { exampleNumber } from "./invoice-number"

export function EditBusinessButton({ settings }: Readonly<{ settings: BusinessSettingsDto }>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="touch" onClick={() => setOpen(true)}>
        Edit
      </Button>
      {open && <BusinessForm settings={settings} onClose={() => setOpen(false)} />}
    </>
  )
}

function BusinessForm({ settings, onClose }: Readonly<{ settings: BusinessSettingsDto; onClose: () => void }>) {
  const [prefix, setPrefix] = useState(settings.invoicePrefix)
  const { save, pending, error } = useFormSave<ActionState>({
    action: (previous, data) => updateBusinessSettingsAction(previous, data, settings),
    done: "Business details saved",
    fallback: "The business details could not be saved.",
    onClose,
  })
  const { address } = settings

  return (
    <FormDialog
      small
      title="Edit business"
      description="New invoices keep the details they were issued with. Invoices from before this page show the details as they are now."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Save changes" pending={pending} error={error} />}
    >
      <div role="group" aria-labelledby="business-invoices" className="grid gap-5">
        <p id="business-invoices" className="text-lg font-bold">On your invoices</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="legalName"
            label="Legal name"
            fieldClassName="sm:col-span-2"
            defaultValue={settings.legalName ?? ""}
            maxLength={255}
            autoComplete="off"
            data-autofocus
          />
          <TextField name="taxId" label="Tax number (MF)" placeholder="1234567/A/M/000" defaultValue={settings.taxId ?? ""} maxLength={255} autoComplete="off" />
          <TextField name="registrationNumber" label="Registration number (RC)" defaultValue={settings.registrationNumber ?? ""} maxLength={255} autoComplete="off" />
          <TextField name="street" label="Street" fieldClassName="sm:col-span-2" defaultValue={address?.street ?? ""} maxLength={255} autoComplete="off" />
          <TextField name="zip" label="Postcode" defaultValue={address?.zip ?? ""} maxLength={20} autoComplete="off" />
          <TextField name="city" label="City" defaultValue={address?.city ?? ""} maxLength={120} autoComplete="off" />
          <TextField name="country" label="Country" fieldClassName="sm:col-span-2" defaultValue={address?.country ?? ""} maxLength={120} autoComplete="off" />
          <TextField name="email" label="Email" type="email" defaultValue={settings.email ?? ""} maxLength={255} autoComplete="off" />
          <TextField name="phone" label="Phone" type="tel" defaultValue={settings.phone ?? ""} maxLength={255} autoComplete="off" />
          <TextField
            name="iban"
            label="IBAN"
            fieldClassName="sm:col-span-2"
            defaultValue={settings.iban ?? ""}
            hint="TN and 22 digits."
            autoComplete="off"
          />
        </div>
      </div>

      <div role="group" aria-labelledby="business-taxes" className="grid gap-5">
        <p id="business-taxes" className="text-lg font-bold">Taxes</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="vatRate"
            label="VAT for new prices, in %"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.01"
            required
            defaultValue={settings.vatRate}
            hint="Prices you already have keep their VAT."
          />
          <TextField
            name="stampDuty"
            label="Stamp duty (timbre), in TND"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.001"
            required
            defaultValue={settings.stampDuty}
            hint="Added once to each invoice."
          />
        </div>
      </div>

      <div role="group" aria-labelledby="business-numbers" className="grid gap-5">
        <p id="business-numbers" className="text-lg font-bold">Invoice numbers</p>
        <TextField
          name="invoicePrefix"
          label="Prefix"
          value={prefix}
          onChange={(event) => setPrefix(event.target.value)}
          maxLength={10}
          required
          hint={prefix.trim() ? `New invoices get a number like ${exampleNumber(prefix)}.` : "1 to 10 letters or digits."}
          autoComplete="off"
        />
      </div>
    </FormDialog>
  )
}
